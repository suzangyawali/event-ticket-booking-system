import mongoose from "mongoose";

function requiredTrimmedString(options = {}) {
  return {
    type: String,
    required: true,
    trim: true,
    ...options,
  };
}

const eventSchema = new mongoose.Schema(
  {
    eventCode: requiredTrimmedString({ unique: true }),
    name: requiredTrimmedString(),
    venue: requiredTrimmedString(),
    category: requiredTrimmedString(),
    date: {
      type: Date,
      required: true,
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Seats available must be a whole number",
      },
    },
  },
  { timestamps: true },
);

const EventModel = mongoose.models.Event || mongoose.model("Event", eventSchema);

export { EventModel };
