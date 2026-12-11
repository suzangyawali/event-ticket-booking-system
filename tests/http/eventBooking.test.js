import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { JwtTokenService } from "../../src/adapters/JwtTokenService.js";
import { createApp } from "../../src/app.js";
import { AUTH_COOKIE_NAME } from "../../src/middleware/authenticate.js";
import { BookingModel } from "../../src/models/BookingModel.js";
import { EventModel } from "../../src/models/EventModel.js";
import { UserModel } from "../../src/models/UserModel.js";
import { MongoEventRepository } from "../../src/repositories/MongoEventRepository.js";
import { EventService } from "../../src/services/EventService.js";

const validEvent = {
  eventCode: "EVT-2099-BOOKING",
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
let userCookie;
let eventRepository;

async function createEvent(overrides = {}) {
  return EventModel.create({ ...validEvent, ...overrides });
}

async function requestBooking(eventId, tickets, cookie = userCookie) {
  let response = request(app).post(`/api/events/${eventId}/book`);
  if (cookie) {
    response = response.set("Cookie", cookie);
  }
  return response.send({ tickets });
}

async function expectSeatsUnchanged(event, originalSeats) {
  const storedEvent = await EventModel.findById(event._id).lean();
  expect(storedEvent.seatsAvailable).toBe(originalSeats);
  await expect(BookingModel.countDocuments({ event: event._id })).resolves.toBe(0);
}

describe("POST /api/events/:id/book", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Promise.all([EventModel.init(), BookingModel.init(), UserModel.init()]);

    user = await UserModel.create({
      name: "Booking User",
      email: "booking-user@example.com",
      passwordHash: "test-hash",
      role: "USER",
    });

    const tokenService = new JwtTokenService("event-booking-test-secret");
    userCookie = `${AUTH_COOKIE_NAME}=${tokenService.sign({
      sub: user._id.toString(),
      role: user.role,
    })}`;
    eventRepository = new MongoEventRepository();
    const eventService = new EventService({ repository: eventRepository });
    app = createApp({ authService: {}, tokenService, eventService });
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

  it("allows an authenticated user to book two tickets with 201", async () => {
    const event = await createEvent();

    const response = await requestBooking(event._id, 2);

    expect(response.status).toBe(201);
  });

  it("stores the booking with user, event, tickets, total price, time and confirmed status", async () => {
    const event = await createEvent();

    const response = await requestBooking(event._id, 2);

    expect(response.status).toBe(201);
    const booking = await BookingModel.findOne({ event: event._id }).lean();
    expect(booking).toMatchObject({
      user: user._id,
      event: event._id,
      tickets: 2,
      totalPrice: 91,
      status: "confirmed",
    });
    expect(booking.bookedAt).toBeInstanceOf(Date);
  });

  it("decreases available seats by the number of tickets booked", async () => {
    const event = await createEvent();

    const response = await requestBooking(event._id, 2);

    expect(response.status).toBe(201);
    const updatedEvent = await EventModel.findById(event._id).lean();
    expect(updatedEvent.seatsAvailable).toBe(8);
  });

 it("restores reserved seats when booking persistence fails", async () => {
  const event = await createEvent();

  const createBooking = jest
    .spyOn(eventRepository, "createBooking")
    .mockRejectedValueOnce(new Error("Booking persistence failed"));

  let response;

  try {
    response = await requestBooking(event._id, 2);
  } finally {
    createBooking.mockRestore();
  }

  expect(response.status).toBe(500);
  await expectSeatsUnchanged(event, validEvent.seatsAvailable);
});

  it.each([0, -1, 1.5])("rejects invalid ticket count %s without changing seats", async (tickets) => {
    const event = await createEvent();

    const response = await requestBooking(event._id, tickets);

    expect(response.status).toBe(400);
    await expectSeatsUnchanged(event, validEvent.seatsAvailable);
  });

  it("rejects a booking exceeding available seats without changing seats", async () => {
    const event = await createEvent({ seatsAvailable: 1 });

    const response = await requestBooking(event._id, 2);

    expect(response.status).toBe(400);
    await expectSeatsUnchanged(event, 1);
  });

  it("returns 404 when the event does not exist", async () => {
    const response = await requestBooking(new mongoose.Types.ObjectId(), 1);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects booking a past event without changing seats", async () => {
    const event = await createEvent({ date: new Date("2000-01-15T20:00:00.000Z") });

    const response = await requestBooking(event._id, 1);

    expect(response.status).toBe(400);
    await expectSeatsUnchanged(event, validEvent.seatsAvailable);
  });

  it("rejects an unauthenticated request without changing seats", async () => {
    const event = await createEvent();

    const response = await requestBooking(event._id, 2, null);

    expect(response.status).toBe(401);
    await expectSeatsUnchanged(event, validEvent.seatsAvailable);
  });
});
