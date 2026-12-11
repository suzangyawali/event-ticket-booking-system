import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true,
  },
  tickets: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: "Tickets must be a whole number",
    },
  },
  totalPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  bookedAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  status: {
    type: String,
    enum: ["confirmed", "cancelled"],
    required: true,
    default: "confirmed",
  },
});

const BookingModel = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);

export { BookingModel };
