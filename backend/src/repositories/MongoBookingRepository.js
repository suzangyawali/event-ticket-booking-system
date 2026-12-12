import { BookingModel } from "../models/BookingModel.js";
import { EventModel } from "../models/EventModel.js";

class MongoBookingRepository {
  async listForUser(userId) {
    return BookingModel.find({ user: userId })
      .populate("event")
      .sort({ bookedAt: -1 })
      .lean();
  }

  async findForCancellation(bookingId) {
    return BookingModel.findById(bookingId).populate("event").lean();
  }

  async markCancelled(bookingId, userId) {
    return BookingModel.findOneAndUpdate(
      { _id: bookingId, user: userId, status: "confirmed" },
      { $set: { status: "cancelled" } },
      { returnDocument: "after" },
    ).lean();
  }

  async restoreEventSeats(eventId, tickets) {
    return EventModel.findByIdAndUpdate(
      eventId,
      { $inc: { seatsAvailable: tickets } },
      { returnDocument: "after" },
    ).lean();
  }

  async revertCancellation(bookingId, userId) {
    return BookingModel.updateOne(
      { _id: bookingId, user: userId, status: "cancelled" },
      { $set: { status: "confirmed" } },
    );
  }
}

export { MongoBookingRepository };
