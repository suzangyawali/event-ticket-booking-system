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
  eventCode: "EVT-2099-001",
  name: "Winter Concert",
  venue: "Civic Hall",
  category: "concert",
  date: new Date("2099-01-15T20:00:00.000Z"),
  ticketPrice: 45.5,
  seatsAvailable: 120,
};

let mongoServer;
let app;
let userCookie;

describe("GET /api/events/:id", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([EventModel.init(), UserModel.init()]);

    const user = await UserModel.create({
      name: "Test User",
      email: "event-detail-user@example.com",
      passwordHash: "test-hash",
      role: "USER",
    });
    const tokenService = new JwtTokenService("event-detail-test-secret");
    userCookie = `${AUTH_COOKIE_NAME}=${tokenService.sign({
      sub: user._id.toString(),
      role: user.role,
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

  it("returns the requested event", async () => {
    const event = await EventModel.create(validEvent);

    const response = await request(app)
      .get(`/api/events/${event.id}`)
      .set("Cookie", userCookie);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      event: expect.objectContaining({
        _id: event.id,
        eventCode: validEvent.eventCode,
        name: validEvent.name,
        venue: validEvent.venue,
        category: validEvent.category,
        date: validEvent.date.toISOString(),
        ticketPrice: validEvent.ticketPrice,
        seatsAvailable: validEvent.seatsAvailable,
      }),
    });
  });

  it("returns 404 when the event does not exist", async () => {
    const response = await request(app)
      .get(`/api/events/${new mongoose.Types.ObjectId()}`)
      .set("Cookie", userCookie);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: "NOT_FOUND", message: "Event not found" },
    });
  });

  it("returns a validation error for an invalid MongoDB ID", async () => {
    const response = await request(app)
      .get("/api/events/not-a-mongodb-id")
      .set("Cookie", userCookie);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
