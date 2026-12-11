
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from "@jest/globals";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

import { EventModel } from "../../src/models/EventModel.js";
import { MongoEventRepository } from "../../src/repositories/MongoEventRepository.js";

const validEvent = {
  eventCode: "EVT-2027-001",
  name: "Winter Concert",
  venue: "Civic Hall",
  category: "concert",
  date: new Date("2099-01-15T20:00:00.000Z"),
  ticketPrice: 45.5,
  seatsAvailable: 120,
};

let mongoServer;
let repository;

describe("MongoEventRepository", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await EventModel.init();

    repository = new MongoEventRepository();
  });

  afterEach(async () => {
    await EventModel.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer?.stop();
  });

  it("returns upcoming events from MongoDB", async () => {
    await EventModel.create(validEvent);

    const events = await repository.listUpcoming();

    expect(events).toHaveLength(1);
    expect(events[0].eventCode).toBe("EVT-2027-001");
  });
});
