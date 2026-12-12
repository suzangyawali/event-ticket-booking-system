import { afterAll, afterEach, beforeAll, describe, expect, it } from "@jest/globals";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { JwtTokenService } from "../../src/adapters/JwtTokenService.js";
import { createApp } from "../../src/app.js";
import { AUTH_COOKIE_NAME } from "../../src/middleware/authenticate.js";
import { EventModel } from "../../src/models/EventModel.js";
import { UserModel } from "../../src/models/UserModel.js";
import { MongoEventRepository } from "../../src/repositories/MongoEventRepository.js";
import { EventService } from "../../src/services/EventService.js";

const INITIAL_SEATS = 120;
const validEvent = {
  eventCode: "EVT-2099-ADD-SEATS",
  name: "Seats Test Concert",
  venue: "Civic Hall",
  category: "concert",
  date: "2099-01-15T20:00:00.000Z",
  ticketPrice: 45.5,
  seatsAvailable: INITIAL_SEATS,
};

let mongoServer;
let app;
let userCookie;
let adminCookie;

async function createEvent() {
  return EventModel.create({
    ...validEvent,
    eventCode: `EVT-${new mongoose.Types.ObjectId().toString()}`,
  });
}

function addSeatsRequest(eventId, seats, cookie) {
  let testRequest = request(app).post(`/api/events/${eventId}/add-seats`);
  if (cookie) {
    testRequest = testRequest.set("Cookie", cookie);
  }
  if (seats !== undefined) {
    testRequest = testRequest.send({ seats });
  }
  return testRequest;
}

async function expectSeatsUnchanged(event) {
  await expect(EventModel.findById(event._id).lean()).resolves.toMatchObject({
    seatsAvailable: INITIAL_SEATS,
  });
}

describe("POST /api/events/:id/add-seats", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([EventModel.init(), UserModel.init()]);

    const [user, admin] = await UserModel.create([
      {
        name: "Seats Test User",
        email: "add-seats-user@example.com",
        passwordHash: "test-hash",
        role: "USER",
      },
      {
        name: "Seats Test Admin",
        email: "add-seats-admin@example.com",
        passwordHash: "test-hash",
        role: "ADMIN",
      },
    ]);

    const tokenService = new JwtTokenService("event-add-seats-test-secret");
    userCookie = `${AUTH_COOKIE_NAME}=${tokenService.sign({
      sub: user._id.toString(),
      role: user.role,
    })}`;
    adminCookie = `${AUTH_COOKIE_NAME}=${tokenService.sign({
      sub: admin._id.toString(),
      role: admin.role,
    })}`;

    const eventService = new EventService({ repository: new MongoEventRepository() });
    app = createApp({ authService: {}, tokenService, eventService });
  });

  afterEach(async () => {
    await EventModel.deleteMany({});
  });

  afterAll(async () => {
    await UserModel.deleteMany({});
    await mongoose.disconnect();
    await mongoServer?.stop();
  });

  it("allows an ADMIN to add seats and returns 200", async () => {
    const event = await createEvent();

    const response = await addSeatsRequest(event._id, 50, adminCookie);

    expect(response.status).toBe(200);
  });

  it("increases available seats by exactly the requested amount and returns the updated event", async () => {
    const event = await createEvent();

    const response = await addSeatsRequest(event._id, 50, adminCookie);

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      _id: event._id.toString(),
      eventCode: event.eventCode,
      seatsAvailable: INITIAL_SEATS + 50,
    });
    await expect(EventModel.findById(event._id).lean()).resolves.toMatchObject({
      seatsAvailable: INITIAL_SEATS + 50,
    });
  });

  it("rejects an unauthenticated request with 401 without changing seats", async () => {
    const event = await createEvent();

    const response = await addSeatsRequest(event._id, 50);

    expect(response.status).toBe(401);
    await expectSeatsUnchanged(event);
  });

  it("rejects an authenticated USER with 403 without changing seats", async () => {
    const event = await createEvent();

    const response = await addSeatsRequest(event._id, 50, userCookie);

    expect(response.status).toBe(403);
    await expectSeatsUnchanged(event);
  });

  it("returns 404 for a nonexistent event", async () => {
    const response = await addSeatsRequest(new mongoose.Types.ObjectId(), 50, adminCookie);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      error: { code: "NOT_FOUND" },
    });
  });

  it("rejects a missing seats field with a validation error without changing seats", async () => {
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Cookie", adminCookie)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        message: expect.any(String),
      },
    });
    await expectSeatsUnchanged(event);
  });

  it.each([
    ["zero", 0],
    ["negative", -5],
    ["decimal", 1.5],
    ["numeric string", "50"],
    ["non-numeric string", "many"],
  ])("rejects %s seat counts with a validation error and leaves seats unchanged", async (_label, seats) => {
    const event = await createEvent();

    const response = await addSeatsRequest(event._id, seats, adminCookie);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        message: expect.any(String),
      },
    });
    await expectSeatsUnchanged(event);
  });
});
