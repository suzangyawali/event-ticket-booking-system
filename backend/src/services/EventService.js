import { NotFoundError, ValidationError } from "../errors/AppError.js";

class EventService {
  constructor(options = {}) {
    if (typeof options === "function") {
      this.clock = options;
      this.events = [];
      this.repository = null;
      return;
    }

    this.clock = options.clock || options.now || (() => new Date());
    this.events = options.events || [];
    this.repository = options.repository || options.eventRepository || null;
  }

  async create(eventData) {
    if (!this.repository || typeof this.repository.create !== "function") {
      throw new Error("An event repository with a create method is required");
    }

    try {
      return await this.repository.create(eventData);
    } catch (error) {
      if (error?.name === "ValidationError") {
        const messages = Object.values(error.errors || {}).map(({ message }) => message);
        throw new ValidationError(messages.join(", ") || "Event data is invalid");
      }
      throw error;
    }
  }

  async update(id, eventData) {
    if (!this.repository || typeof this.repository.updateById !== "function") {
      throw new Error("An event repository with an updateById method is required");
    }

    try {
      const event = await this.repository.updateById(id, eventData);
      if (!event) {
        throw new NotFoundError("Event not found");
      }
      return event;
    } catch (error) {
      if (error?.name === "ValidationError") {
        const messages = Object.values(error.errors || {}).map(({ message }) => message);
        throw new ValidationError(messages.join(", ") || "Event data is invalid");
      }
      throw error;
    }
  }

  async delete(id) {
    if (!this.repository || typeof this.repository.deleteById !== "function") {
      throw new Error("An event repository with a deleteById method is required");
    }

    const event = await this.repository.deleteById(id);
    if (!event) {
      throw new NotFoundError("Event not found");
    }
  }

  async addSeats(id, seats) {
    if (!Number.isInteger(seats) || seats <= 0) {
      throw new ValidationError("Seats must be a positive whole number");
    }
    if (!this.repository || typeof this.repository.addSeats !== "function") {
      throw new Error("An event repository with an addSeats method is required");
    }

    const event = await this.repository.addSeats(id, seats);
    if (!event) {
      throw new NotFoundError("Event not found");
    }
    return event;
  }

  async listUpcoming(events) {
    let source = events;

    if (!source) {
      if (this.repository) {
        if (typeof this.repository.listUpcoming === "function") {
          source = await this.repository.listUpcoming();
        } else if (typeof this.repository.findAll === "function") {
          source = await this.repository.findAll();
        } else if (typeof this.repository.list === "function") {
          source = await this.repository.list();
        } else {
          source = [];
        }
      } else {
        source = this.events;
      }
    }

    if (source && !Array.isArray(source) && Array.isArray(source.events)) {
      source = source.events;
    }

    const clockValue = typeof this.clock === "function" ? this.clock() : this.clock;
    const now = new Date(clockValue).getTime();

    return (Array.isArray(source) ? source : [])
      .filter((event) => {
        const value = event.startsAt ?? event.startAt ?? event.date;
        const start = new Date(value).getTime();
        return Number.isFinite(start) && start >= now;
      })
      .sort((a, b) => {
        const aValue = new Date(a.startsAt ?? a.startAt ?? a.date).getTime();
        const bValue = new Date(b.startsAt ?? b.startAt ?? b.date).getTime();
        return aValue - bValue;
      });
  }

  async search(filters = {}) {
    if (!this.repository || typeof this.repository.search !== "function") {
      throw new Error("An event repository with a search method is required");
    }

    return this.repository.search(filters);
  }

  async getById(id) {
    if (!this.repository || typeof this.repository.findById !== "function") {
      throw new Error("An event repository with a findById method is required");
    }

    try {
      const event = await this.repository.findById(id);
      if (!event) {
        throw new NotFoundError("Event not found");
      }
      return event;
    } catch (error) {
      if (error?.name === "CastError") {
        throw new ValidationError("Event ID is invalid");
      }
      throw error;
    }
  }

  async book(eventId, userId, tickets) {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError("Tickets must be a positive whole number");
    }
    if (
      !this.repository ||
      typeof this.repository.reserveSeats !== "function" ||
      typeof this.repository.releaseSeats !== "function" ||
      typeof this.repository.findById !== "function" ||
      typeof this.repository.createBooking !== "function"
    ) {
      throw new Error("Event repository booking methods are required");
    }

    const clockValue = typeof this.clock === "function" ? this.clock() : this.clock;
    const now = new Date(clockValue);
    const event = await this.repository.reserveSeats(eventId, tickets, now);
    if (!event) {
      const existingEvent = await this.repository.findById(eventId);
      if (!existingEvent) {
        throw new NotFoundError("Event not found");
      }
      if (new Date(existingEvent.date) <= now) {
        throw new ValidationError("This event has already started");
      }
      throw new ValidationError("Not enough seats available");
    }

    try {
      return await this.repository.createBooking({
        user: userId,
        event: event._id,
        tickets,
        totalPrice: event.ticketPrice * tickets,
      });
    } catch (error) {
      await this.repository.releaseSeats(event._id, tickets);
      throw error;
    }
  }
}

export { EventService };
