import { ConflictError } from "../errors/AppError.js";
import { BookingModel } from "../models/BookingModel.js";
import { EventModel } from "../models/EventModel.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function incrementAvailableSeats(eventId, seats) {
  return EventModel.findByIdAndUpdate(
    eventId,
    { $inc: { seatsAvailable: seats } },
    { returnDocument: "after" },
  ).lean();
}

class MongoEventRepository {
  async create(data) {
    try {
      const event = await EventModel.create(data);
      return event.toObject();
    } catch (error) {
      if (error?.code === 11000) {
        throw new ConflictError("An event with this event code already exists");
      }
      throw error;
    }
  }

  async reserveSeats(eventId, tickets, now = new Date()) {
    return EventModel.findOneAndUpdate(
      {
        _id: eventId,
        date: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { returnDocument: "after" },
    ).lean();
  }

  async releaseSeats(eventId, tickets) {
    return incrementAvailableSeats(eventId, tickets);
  }

  async addSeats(eventId, seats) {
    return incrementAvailableSeats(eventId, seats);
  }

  async findById(id) {
    return EventModel.findById(id).lean();
  }

  async createBooking(data) {
    const booking = await BookingModel.create(data);
    return booking.toObject();
  }

  async updateById(id, data) {
    try {
      return await EventModel.findByIdAndUpdate(id, data, {
        returnDocument: "after",
        runValidators: true,
      }).lean();
    } catch (error) {
      if (error?.code === 11000) {
        throw new ConflictError("An event with this event code already exists");
      }
      throw error;
    }
  }

  async deleteById(id) {
    return EventModel.findByIdAndDelete(id).lean();
  }

  async listUpcoming() {
    return EventModel.find({
      date: { $gte: new Date() },
    })
      .sort({ date: 1 })
      .lean();
  }

  async search(filters = {}) {
    const query = {};

    for (const field of ["name", "venue"]) {
      const value = filters[field]?.trim();
      if (value) {
        query[field] = { $regex: escapeRegex(value), $options: "i" };
      }
    }

    const category = filters.category?.trim();
    if (category) {
      query.category = {
        $regex: `^${escapeRegex(category)}$`,
        $options: "i",
      };
    }

    const date = {};
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      startDate.setUTCHours(0, 0, 0, 0);
      date.$gte = startDate;
    }
    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setUTCHours(23, 59, 59, 999);
      date.$lte = endDate;
    }
    if (Object.keys(date).length > 0) {
      query.date = date;
    }

    const ticketPrice = {};
    if (filters.minPrice !== undefined && filters.minPrice !== "") {
      ticketPrice.$gte = Number(filters.minPrice);
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== "") {
      ticketPrice.$lte = Number(filters.maxPrice);
    }
    if (Object.keys(ticketPrice).length > 0) {
      query.ticketPrice = ticketPrice;
    }

    return EventModel.find(query).sort({ date: 1 }).lean();
  }
}

export { MongoEventRepository };
