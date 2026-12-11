import { BookingModel } from "../models/BookingModel.js";

class MongoBookingRepository {
  async listForUser(userId) {
    return BookingModel.find({ user: userId })
      .populate("event")
      .sort({ bookedAt: -1 })
      .lean();
  }
}

export { MongoBookingRepository };
