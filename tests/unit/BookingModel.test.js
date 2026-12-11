import { describe, expect, it } from "@jest/globals";
import mongoose from "mongoose";
import { BookingModel } from "../../src/models/BookingModel.js";

const validBooking = {
  user: new mongoose.Types.ObjectId(),
  event: new mongoose.Types.ObjectId(),
  tickets: 2,
  totalPrice: 91,
};

describe("BookingModel", () => {
  it("accepts a valid booking and supplies default fields", async () => {
    const booking = new BookingModel(validBooking);

    await expect(booking.validate()).resolves.toBeUndefined();
    expect(booking.status).toBe("confirmed");
    expect(booking.bookedAt).toBeInstanceOf(Date);
  });

  it.each(["user", "event", "tickets", "totalPrice"])("requires %s", async (field) => {
    const bookingData = { ...validBooking };
    delete bookingData[field];

    await expect(new BookingModel(bookingData).validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ [field]: expect.anything() }),
    });
  });

  it("stores user and event as references to their models", () => {
    expect(BookingModel.schema.path("user").instance).toBe("ObjectId");
    expect(BookingModel.schema.path("user").options.ref).toBe("User");
    expect(BookingModel.schema.path("event").instance).toBe("ObjectId");
    expect(BookingModel.schema.path("event").options.ref).toBe("Event");
  });

  it.each([0, -1, 1.5])("rejects invalid ticket count %s", async (tickets) => {
    const booking = new BookingModel({ ...validBooking, tickets });

    await expect(booking.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ tickets: expect.anything() }),
    });
  });

  it("rejects a negative total price", async () => {
    const booking = new BookingModel({ ...validBooking, totalPrice: -1 });

    await expect(booking.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ totalPrice: expect.anything() }),
    });
  });

  it("rejects a status outside the booking lifecycle", async () => {
    const booking = new BookingModel({ ...validBooking, status: "pending" });

    await expect(booking.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ status: expect.anything() }),
    });
  });

  it("allows a cancelled booking status", async () => {
    const booking = new BookingModel({ ...validBooking, status: "cancelled" });

    await expect(booking.validate()).resolves.toBeUndefined();
  });
});
