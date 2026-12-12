import { describe, expect, it } from "@jest/globals";
import { EventService } from "../../src/services/EventService.js";

describe("EventService", () => {
  it("filters past events using an injected clock", async () => {
    const clock = () => new Date("2026-12-11T12:00:00.000Z");
    const events = [
      {
        id: "past",
        title: "Past event",
        startsAt: "2026-12-10T12:00:00.000Z",
      },
      {
        id: "future",
        title: "Future event",
        startsAt: "2026-12-12T12:00:00.000Z",
      },
    ];
    const service = new EventService({ clock, events });

    await expect(service.listUpcoming()).resolves.toEqual([events[1]]);
  });
});
