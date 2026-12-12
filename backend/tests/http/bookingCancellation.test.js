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
import { BookingService } from "../../src/services/BookingService.js";

const INITIAL_SEATS_AVAILABLE = 8;
const BOOKED_TICKETS = 2;

let mongoServer;
let app;
let owner;
let otherUser;
let ownerCookie;
let otherUserCookie;

function cookieFor(tokenService, user) {
  const token = tokenService.sign({
    sub: user._id.toString(),
    role: user.role,
  });
  return `${AUTH_COOKIE_NAME}=${token}`;
}

async function createBooking({ eventDate, status = "confirmed" } = {}) {
  const event = await EventModel.create({
    eventCode: `EVT-${new mongoose.Types.ObjectId().toString()}`,
    name: "Cancellation Test Concert",
    venue: "Civic Hall",
    category: "concert",
    date: eventDate ?? new Date(Date.now() + 60 * 60 * 1000),
    ticketPrice: 40,
    seatsAvailable: INITIAL_SEATS_AVAILABLE,
  });
  const booking = await BookingModel.create({
    user: owner._id,
    event: event._id,
    tickets: BOOKED_TICKETS,
    totalPrice: BOOKED_TICKETS * 40,
    status,
  });

  return { booking, event };
}

function cancelRequest(bookingId, cookie) {
  let testRequest = request(app).post(`/api/bookings/${bookingId}/cancel`);
  if (cookie) {
    testRequest = testRequest.set("Cookie", cookie);
  }
  return testRequest;
}

async function expectBookingAndSeatsUnchanged(booking, event, expectedStatus = "confirmed") {
  const [storedBooking, storedEvent] = await Promise.all([
    BookingModel.findById(booking._id).lean(),
    EventModel.findById(event._id).lean(),
  ]);

  expect(storedBooking.status).toBe(expectedStatus);
  expect(storedEvent.seatsAvailable).toBe(INITIAL_SEATS_AVAILABLE);
}

describe("POST /api/bookings/:id/cancel", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([BookingModel.init(), EventModel.init(), UserModel.init()]);

    [owner, otherUser] = await UserModel.create([
      {
        name: "Booking Owner",
        email: "cancel-owner@example.com",
        passwordHash: "test-hash",
        role: "USER",
      },
      {
        name: "Another User",
        email: "cancel-other@example.com",
        passwordHash: "test-hash",
        role: "USER",
      },
    ]);

    const tokenService = new JwtTokenService("booking-cancellation-test-secret");
    ownerCookie = cookieFor(tokenService, owner);
    otherUserCookie = cookieFor(tokenService, otherUser);
    const bookingService = new BookingService({
      repository: new MongoBookingRepository(),
    });
    app = createApp({ authService: {}, tokenService, bookingService });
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

  it("allows the authenticated booking owner to cancel successfully", async () => {
    const { booking } = await createBooking();

    const response = await cancelRequest(booking._id, ownerCookie);

    expect(response.status).toBe(200);
  });

  it("changes the booking status to cancelled", async () => {
    const { booking } = await createBooking();

    const response = await cancelRequest(booking._id, ownerCookie);

    expect(response.status).toBe(200);
    await expect(BookingModel.findById(booking._id).lean()).resolves.toMatchObject({
      status: "cancelled",
    });
  });

  it("restores the booked tickets to the event's available seats", async () => {
    const { booking, event } = await createBooking();

    const response = await cancelRequest(booking._id, ownerCookie);

    expect(response.status).toBe(200);
    const storedEvent = await EventModel.findById(event._id).lean();
    expect(storedEvent.seatsAvailable).toBe(INITIAL_SEATS_AVAILABLE + BOOKED_TICKETS);
  });

  it("rejects an unauthenticated cancellation with 401 without changing booking or seats", async () => {
    const { booking, event } = await createBooking();

    const response = await cancelRequest(booking._id);

    expect(response.status).toBe(401);
    await expectBookingAndSeatsUnchanged(booking, event);
  });

  it("prevents another user from cancelling the booking with 403", async () => {
    const { booking, event } = await createBooking();

    const response = await cancelRequest(booking._id, otherUserCookie);

    expect(response.status).toBe(403);
    await expectBookingAndSeatsUnchanged(booking, event);
  });

  it("returns 404 when the booking does not exist", async () => {
    const missingBookingId = new mongoose.Types.ObjectId();

    const response = await cancelRequest(missingBookingId, ownerCookie);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects cancellation after the event starts without changing booking or seats", async () => {
    const { booking, event } = await createBooking({
      eventDate: new Date(Date.now() - 60 * 1000),
    });

    const response = await cancelRequest(booking._id, ownerCookie);

    expect(response.status).toBe(400);
    await expectBookingAndSeatsUnchanged(booking, event);
  });

  it("rejects cancelling an already-cancelled booking with 409", async () => {
    const { booking, event } = await createBooking({
      status: "cancelled",
    });

    const response = await cancelRequest(booking._id, ownerCookie);

    expect(response.status).toBe(409);
    await expectBookingAndSeatsUnchanged(booking, event, "cancelled");
  });

  it("does not change booking status or seats when cancellation fails", async () => {
    const { booking, event } = await createBooking();

    const response = await cancelRequest(booking._id, otherUserCookie);

    expect(response.status).toBe(403);
    await expectBookingAndSeatsUnchanged(booking, event);
  });
});
