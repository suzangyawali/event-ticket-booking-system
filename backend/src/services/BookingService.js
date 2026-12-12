import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../errors/AppError.js";

class BookingService {
  constructor({ repository } = {}) {
    this.repository = repository;
  }

  async listForUser(userId) {
    if (!this.repository || typeof this.repository.listForUser !== "function") {
      throw new Error("A booking repository with a listForUser method is required");
    }

    return this.repository.listForUser(userId);
  }

  async cancel(bookingId, userId) {
    const booking = await this.repository.findForCancellation(bookingId);
    if (!booking) {
      throw new NotFoundError("Booking not found");
    }
    if (booking.user.toString() !== userId) {
      throw new ForbiddenError("Only the booking owner can cancel this booking");
    }
    if (booking.status === "cancelled") {
      throw new ConflictError("Booking has already been cancelled");
    }
    if (!booking.event) {
      throw new NotFoundError("Event not found");
    }
    if (new Date(booking.event.date) <= new Date()) {
      throw new ValidationError("Bookings can only be cancelled before the event starts");
    }

    const cancelledBooking = await this.repository.markCancelled(bookingId, userId);
    if (!cancelledBooking) {
      const currentBooking = await this.repository.findForCancellation(bookingId);
      if (!currentBooking) {
        throw new NotFoundError("Booking not found");
      }
      if (currentBooking.user.toString() !== userId) {
        throw new ForbiddenError("Only the booking owner can cancel this booking");
      }
      if (currentBooking.status === "cancelled") {
        throw new ConflictError("Booking has already been cancelled");
      }
      throw new ConflictError("Booking could not be cancelled");
    }

    let restoredEvent;
    try {
      restoredEvent = await this.repository.restoreEventSeats(
        booking.event._id,
        cancelledBooking.tickets,
      );
    } catch (error) {
      await this.repository.revertCancellation(bookingId, userId);
      throw error;
    }

    if (!restoredEvent) {
      await this.repository.revertCancellation(bookingId, userId);
      throw new NotFoundError("Event not found");
    }

    return cancelledBooking;
  }
}

export { BookingService };
