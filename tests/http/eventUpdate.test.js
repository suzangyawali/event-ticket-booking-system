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
  date: "2099-01-15T20:00:00.000Z",
  ticketPrice: 45.5,
  seatsAvailable: 120,
};

let mongoServer;
let app;
let userCookie;
let adminCookie;

describe("PUT /api/events/:id", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([EventModel.init(), UserModel.init()]);

    const [user, admin] = await UserModel.create([
      {
        name: "Test User",
        email: "update-user@example.com",
        passwordHash: "test-hash",
        role: "USER",
      },
      {
        name: "Test Admin",
        email: "update-admin@example.com",
        passwordHash: "test-hash",
        role: "ADMIN",
      },
    ]);

    const tokenService = new JwtTokenService("event-update-test-secret");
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
    const response = await request(app)
      .put(`/api/events/${new mongoose.Types.ObjectId()}`)
      .send({ name: "Updated Concert" });

    expect(response.status).toBe(401);
  });

  it("rejects an authenticated USER", async () => {
    const event = await EventModel.create(validEvent);
    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Cookie", userCookie)
      .send({ name: "Updated Concert" });

    expect(response.status).toBe(403);
  });

  it("allows an ADMIN to update an event and persists the changes", async () => {
    const event = await EventModel.create(validEvent);
    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Cookie", adminCookie)
      .send({ ...validEvent, name: "Updated Concert", ticketPrice: 60 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      _id: event.id,
      name: "Updated Concert",
      ticketPrice: 60,
    });

    await expect(EventModel.findById(event.id).lean()).resolves.toMatchObject({
      name: "Updated Concert",
      ticketPrice: 60,
    });
  });

  it("returns 404 when the event does not exist", async () => {
    const response = await request(app)
      .put(`/api/events/${new mongoose.Types.ObjectId()}`)
      .set("Cookie", adminCookie)
      .send({ name: "Updated Concert" });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects invalid event updates", async () => {
    const event = await EventModel.create(validEvent);
    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Cookie", adminCookie)
      .send({ ...validEvent, ticketPrice: -1 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects an eventCode already used by another event", async () => {
    const event = await EventModel.create(validEvent);
    await EventModel.create({ ...validEvent, eventCode: "EVT-2099-002" });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Cookie", adminCookie)
      .send({ ...validEvent, eventCode: "EVT-2099-002" });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });
});
