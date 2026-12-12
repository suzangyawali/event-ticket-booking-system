import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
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

const seedEvents = [
  {
    eventCode: "EVT-2099-001",
    name: "Winter Lights Concert",
    venue: "North Hall",
    category: "concert",
    date: new Date("2099-01-15T20:00:00.000Z"),
    ticketPrice: 45,
    seatsAvailable: 100,
  },
  {
    eventCode: "EVT-2099-002",
    name: "Technology Summit",
    venue: "North Hall",
    category: "conference",
    date: new Date("2099-05-10T09:00:00.000Z"),
    ticketPrice: 200,
    seatsAvailable: 250,
  },
  {
    eventCode: "EVT-2099-003",
    name: "Spring Theatre",
    venue: "Grand Theatre",
    category: "theatre",
    date: new Date("2099-03-20T19:00:00.000Z"),
    ticketPrice: 60,
    seatsAvailable: 80,
  },
];

let mongoServer;
let app;
let userCookie;

describe("GET /api/events/search", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([EventModel.init(), UserModel.init()]);

    const user = await UserModel.create({
      name: "Search User",
      email: "search-user@example.com",
      passwordHash: "test-hash",
      role: "USER",
    });
    const tokenService = new JwtTokenService("event-search-test-secret");
    userCookie = `${AUTH_COOKIE_NAME}=${tokenService.sign({
      sub: user._id.toString(),
      role: user.role,
    })}`;
    const eventService = new EventService({ repository: new MongoEventRepository() });
    app = createApp({ authService: {}, tokenService, eventService });
  });

  beforeEach(async () => {
    await EventModel.insertMany(seedEvents);
  });

  afterEach(async () => {
    await EventModel.deleteMany({});
  });

  afterAll(async () => {
    await UserModel.deleteMany({});
    await mongoose.disconnect();
    await mongoServer?.stop();
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/api/events/search");

    expect(response.status).toBe(401);
  });

  it("searches event names case-insensitively", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Cookie", userCookie)
      .query({ name: "winter lights" });

    expect(response.status).toBe(200);
    expect(response.body.events.map(({ eventCode }) => eventCode)).toEqual(["EVT-2099-001"]);
  });

  it("filters by venue", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Cookie", userCookie)
      .query({ venue: "north" });

    expect(response.status).toBe(200);
    expect(response.body.events.map(({ eventCode }) => eventCode)).toEqual([
      "EVT-2099-001",
      "EVT-2099-002",
    ]);
  });

  it("filters by category", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Cookie", userCookie)
      .query({ category: "conference" });

    expect(response.status).toBe(200);
    expect(response.body.events.map(({ eventCode }) => eventCode)).toEqual(["EVT-2099-002"]);
  });

  it("filters by an inclusive date range", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Cookie", userCookie)
      .query({ startDate: "2099-03-01", endDate: "2099-04-01" });

    expect(response.status).toBe(200);
    expect(response.body.events.map(({ eventCode }) => eventCode)).toEqual(["EVT-2099-003"]);
  });

  it("includes events occurring later on the selected end date", async () => {
    await EventModel.create({
      ...seedEvents[2],
      eventCode: "EVT-2099-004",
      name: "End of Day Theatre",
      date: new Date("2099-04-01T23:59:59.999Z"),
    });

    const response = await request(app)
      .get("/api/events/search")
      .set("Cookie", userCookie)
      .query({ startDate: "2099-03-01", endDate: "2099-04-01" });

    expect(response.status).toBe(200);
    expect(response.body.events.map(({ eventCode }) => eventCode)).toEqual([
      "EVT-2099-003",
      "EVT-2099-004",
    ]);
  });

  it("filters by an inclusive price range", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Cookie", userCookie)
      .query({ minPrice: 50, maxPrice: 100 });

    expect(response.status).toBe(200);
    expect(response.body.events.map(({ eventCode }) => eventCode)).toEqual(["EVT-2099-003"]);
  });

  it("combines the supplied filters", async () => {
    const response = await request(app)
      .get("/api/events/search")
      .set("Cookie", userCookie)
      .query({ venue: "north", minPrice: 100, maxPrice: 250 });

    expect(response.status).toBe(200);
    expect(response.body.events.map(({ eventCode }) => eventCode)).toEqual(["EVT-2099-002"]);
  });
});
