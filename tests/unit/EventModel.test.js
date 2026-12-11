import { afterAll, afterEach, beforeAll, describe, expect, it } from "@jest/globals";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { EventModel } from "../../src/models/EventModel.js";

const validEvent = {
  eventCode: "EVT-2027-001",
  name: "Winter Concert",
  venue: "Civic Hall",
  category: "concert",
  date: new Date("2027-01-15T20:00:00.000Z"),
  ticketPrice: 45.5,
  seatsAvailable: 120,
};

let mongoServer;

describe("EventModel", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await EventModel.init();
  });

  afterEach(async () => {
    await EventModel.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer?.stop();
  });

  it("accepts an event with all required fields", async () => {
    const event = new EventModel(validEvent);

    await expect(event.validate()).resolves.toBeUndefined();
  });

  it.each([
    "eventCode",
    "name",
    "venue",
    "category",
    "date",
    "ticketPrice",
    "seatsAvailable",
  ])("requires %s", async (field) => {
    const eventData = { ...validEvent };
    delete eventData[field];

    await expect(new EventModel(eventData).validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ [field]: expect.anything() }),
    });
  });

  it("rejects a negative ticket price", async () => {
    const event = new EventModel({ ...validEvent, ticketPrice: -1 });

    await expect(event.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ ticketPrice: expect.anything() }),
    });
  });

  it.each([-1, 1.5])("rejects invalid seat count %s", async (seatsAvailable) => {
    const event = new EventModel({ ...validEvent, seatsAvailable });

    await expect(event.validate()).rejects.toMatchObject({
      errors: expect.objectContaining({ seatsAvailable: expect.anything() }),
    });
  });

  it("enforces eventCode uniqueness in the database", async () => {
    await EventModel.create(validEvent);

    await expect(
      EventModel.create({ ...validEvent, name: "Another Concert" }),
    ).rejects.toMatchObject({ code: 11000 });
  });
});
