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

const validEvent = {
  eventCode: "EVT-2027-001",
  name: "Winter Concert",
  venue: "Civic Hall",
  category: "concert",
  date: "2027-01-15T20:00:00.000Z",
  ticketPrice: 45.5,
  seatsAvailable: 120,
};

let mongoServer;
let app;
let userCookie;
let adminCookie;

describe("POST /api/events", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([EventModel.init(), UserModel.init()]);

    const [user, admin] = await UserModel.create([
      {
        name: "Test User",
        email: "user@example.com",
        passwordHash: "test-hash",
        role: "USER",
      },
      {
        name: "Test Admin",
        email: "admin@example.com",
        passwordHash: "test-hash",
        role: "ADMIN",
      },
    ]);

    const tokenService = new JwtTokenService("event-creation-test-secret");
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

  it("rejects an unauthenticated request", async () => {
    const response = await request(app).post("/api/events").send(validEvent);

    expect(response.status).toBe(401);
  });

  it("rejects an authenticated USER", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", userCookie)
      .send(validEvent);

    expect(response.status).toBe(403);
  });

  it("allows an ADMIN to create a valid event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", adminCookie)
      .send(validEvent);

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      eventCode: validEvent.eventCode,
      name: validEvent.name,
      venue: validEvent.venue,
      category: validEvent.category,
      ticketPrice: validEvent.ticketPrice,
      seatsAvailable: validEvent.seatsAvailable,
    });
  });

  it("rejects events with missing required fields", async () => {
    const eventData = { ...validEvent };
    delete eventData.name;

    const response = await request(app)
      .post("/api/events")
      .set("Cookie", adminCookie)
      .send(eventData);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a negative ticket price", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", adminCookie)
      .send({ ...validEvent, ticketPrice: -1 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a non-integer seat count", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", adminCookie)
      .send({ ...validEvent, seatsAvailable: 1.5 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a duplicate eventCode with a conflict", async () => {
    await EventModel.create(validEvent);

    const response = await request(app)
      .post("/api/events")
      .set("Cookie", adminCookie)
      .send({ ...validEvent, name: "Another Concert" });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });

  it("persists a successfully created event in MongoDB", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Cookie", adminCookie)
      .send(validEvent);

    expect(response.status).toBe(201);
    await expect(EventModel.findOne({ eventCode: validEvent.eventCode }).lean())
      .resolves.toMatchObject({
        eventCode: validEvent.eventCode,
        name: validEvent.name,
        seatsAvailable: validEvent.seatsAvailable,
      });
  });
});
