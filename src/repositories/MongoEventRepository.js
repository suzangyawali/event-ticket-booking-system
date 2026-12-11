import { ConflictError } from "../errors/AppError.js";
import { EventModel } from "../models/EventModel.js";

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

  async listUpcoming() {
    return EventModel.find({
      date: { $gte: new Date() },
    })
      .sort({ date: 1 })
      .lean();
  }
}

export { MongoEventRepository };
