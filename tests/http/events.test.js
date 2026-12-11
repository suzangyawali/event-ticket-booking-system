import { describe, expect, it } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../../src/app.js";

const upcomingEvents = [
  {
    id: "event-1",
    title: "Campus Concert",
    startsAt: "2026-12-20T18:00:00.000Z",
  },
];

function createTestApp() {
  const tokenService = {
    sign: () => "unused",
    verify: (token) => {
      if (token !== "valid-event-token") {
        throw new jwt.JsonWebTokenError("Invalid token");
      }
      return { sub: "1", role: "USER" };
    },
  };
  const authService = {};
  const eventService = {
    listUpcoming: async () => upcomingEvents,
  };

  return createApp({ authService, tokenService, eventService });
}

describe("Events HTTP API", () => {
  it("requires authentication", async () => {
    const response = await request(createTestApp()).get("/api/events");

    expect(response.status).toBe(401);
  });

  it("rejects an invalid bearer token", async () => {
    const response = await request(createTestApp())
      .get("/api/events")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("lists upcoming events for an authenticated user", async () => {
    const response = await request(createTestApp())
      .get("/api/events")
      .set("Authorization", "Bearer valid-event-token");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: upcomingEvents });
  });
});
