import { afterAll, afterEach, beforeAll, describe, expect, it } from "@jest/globals";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { JwtTokenService } from "../../src/adapters/JwtTokenService.js";
import { createApp } from "../../src/app.js";
import { AUTH_COOKIE_NAME } from "../../src/middleware/authenticate.js";
import { BookingModel } from "../../src/models/BookingModel.js";
import { EventModel } from "../../src/models/EventModel.js";
import { UserModel } from "../../src/models/UserModel.js";
import { MongoBookingRepository } from "../../src/repositories/MongoBookingRepository.js";
import { MongoEventRepository } from "../../src/repositories/MongoEventRepository.js";
import { BookingService } from "../../src/services/BookingService.js";
import { EventService } from "../../src/services/EventService.js";

const eventData = {
  eventCode: "EVT-2099-MY-BOOKING",
  name: "Future Concert",
  venue: "Civic Hall",
  category: "concert",
  date: new Date("2099-01-15T20:00:00.000Z"),
  ticketPrice: 45.5,
  seatsAvailable: 10,
};

let mongoServer;
let app;
let user;
let otherUser;
let userCookie;

function cookieFor(tokenService, account) {
  return `${AUTH_COOKIE_NAME}=${tokenService.sign({
    sub: account._id.toString(),
    role: account.role,
  })}`;
}

describe("GET /api/bookings/me", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([BookingModel.init(), EventModel.init(), UserModel.init()]);

    [user, otherUser] = await UserModel.create([
      {
        name: "Booking Owner",
        email: "booking-owner@example.com",
        passwordHash: "test-hash",
        role: "USER",
      },
      {
        name: "Other User",
        email: "other-booking-user@example.com",
        passwordHash: "test-hash",
        role: "USER",
      },
    ]);

    const tokenService = new JwtTokenService("my-bookings-test-secret");
    userCookie = cookieFor(tokenService, user);
    const eventService = new EventService({ repository: new MongoEventRepository() });
    const bookingService = new BookingService({ repository: new MongoBookingRepository() });
    app = createApp({ authService: {}, tokenService, eventService, bookingService });
  });

  afterEach(async () => {
    await BookingModel.deleteMany({});
    await EventModel.deleteMany({});
  });

  afterAll(async () => {
    await UserModel.deleteMany({});
    await mongoose.disconnect();
    await mongoServer?.stop();
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  it("returns only the logged-in user's bookings with event details", async () => {
    const event = await EventModel.create(eventData);
    const otherEvent = await EventModel.create({
      ...eventData,
      eventCode: "EVT-2099-OTHER-BOOKING",
      name: "Other Concert",
    });
    await BookingModel.create([
      {
        user: user._id,
        event: event._id,
        tickets: 2,
        totalPrice: 91,
      },
      {
        user: otherUser._id,
        event: otherEvent._id,
        tickets: 1,
        totalPrice: 45.5,
      },
    ]);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Cookie", userCookie);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0]).toMatchObject({
      user: user._id.toString(),
      event: {
        _id: event._id.toString(),
        eventCode: eventData.eventCode,
        name: eventData.name,
      },
      tickets: 2,
      totalPrice: 91,
      status: "confirmed",
    });
    expect(response.body.bookings[0].bookedAt).toBeDefined();
  });

  it("returns an empty list when the user has no bookings", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set("Cookie", userCookie);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  });

  it("returns a null event when a booking references a deleted event", async () => {
    const event = await EventModel.create(eventData);
    await BookingModel.create({
      user: user._id,
      event: event._id,
      tickets: 1,
      totalPrice: eventData.ticketPrice,
    });
    await EventModel.deleteOne({ _id: event._id });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Cookie", userCookie);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].event).toBeNull();
  });
});
