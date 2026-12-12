import { describe, expect, it } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { AuthService } from "../../src/services/AuthService.js";

class FakeUserRepository {
  constructor() {
    this.users = [];
  }

  async findByEmail(email) {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async findById(id) {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async create(data) {
    const user = { ...data, id: String(this.users.length + 1) };
    this.users.push(user);
    return user;
  }
}

const fakeHasher = {
  hash: async (plain) => `hashed:${plain}`,
  compare: async (plain, hash) => hash === `hashed:${plain}`,
};

function createTestApp() {
  const users = new FakeUserRepository();
  const tokens = {
    sign: ({ sub, role }) => `token-for-${sub}-${role}`,
    verify: (token) => {
      if (token === "expired-token") {
        throw new jwt.TokenExpiredError("jwt expired", new Date());
      }
      if (token !== "token-for-1-USER") {
        throw new jwt.JsonWebTokenError("Invalid token");
      }
      return { sub: "1", role: "USER" };
    },
  };
  const authService = new AuthService(users, fakeHasher, tokens);
  return createApp({ authService, tokenService: tokens });
}

describe("Auth HTTP API", () => {
  it("registers an account and never returns its password hash", async () => {
    const response = await request(createTestApp())
      .post("/api/auth/register")
      .send({ name: "Asha", email: "asha@example.com", password: "password123" });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "Asha",
      email: "asha@example.com",
      role: "USER",
    });
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it("returns a conflict when an email is registered twice", async () => {
    const app = createTestApp();
    const account = { name: "Asha", email: "asha@example.com", password: "password123" };
    await request(app).post("/api/auth/register").send(account);

    const response = await request(app).post("/api/auth/register").send(account);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });

  it("logs in with an HTTP-only cookie and does not expose the token", async () => {
    const app = createTestApp();
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Asha", email: "asha@example.com", password: "password123" });

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "asha@example.com", password: "password123" });

    expect(response.status).toBe(200);
    expect(response.body).not.toHaveProperty("token");
    expect(response.body.user).toMatchObject({ id: "1", email: "asha@example.com" });
    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringMatching(/^token=token-for-1-USER;/)]),
    );
    expect(response.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
    expect(response.headers["set-cookie"][0]).toMatch(/Max-Age=3600/i);
  });

  it("rejects access to the current-user endpoint without a valid token", async () => {
    const response = await request(createTestApp()).get("/api/auth/me");
    expect(response.status).toBe(401);
  });

  it("rejects an invalid cookie token", async () => {
    const response = await request(createTestApp())
      .get("/api/auth/me")
      .set("Cookie", "token=invalid-token");
    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe("Invalid or expired token");
  });

  it("rejects an expired cookie token", async () => {
    const response = await request(createTestApp())
      .get("/api/auth/me")
      .set("Cookie", "token=expired-token");

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe("Invalid or expired token");
  });

  it("does not accept a bearer token in the Authorization header", async () => {
    const response = await request(createTestApp())
      .get("/api/auth/me")
      .set("Authorization", "Bearer token-for-1-USER");

    expect(response.status).toBe(401);
  });

  it("returns the current user identity for a valid cookie token", async () => {
    const app = createTestApp();
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Asha Example", email: "asha@example.com", password: "password123" });
    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({ email: "asha@example.com", password: "password123" });
    const cookie = loginResponse.headers["set-cookie"][0].split(";")[0];

    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", cookie);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      id: "1",
      name: "Asha Example",
      email: "asha@example.com",
      role: "USER",
    });
    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("prevents caching unauthenticated current-user responses", async () => {
    const response = await request(createTestApp()).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("logs out by clearing the authentication cookie", async () => {
    const response = await request(createTestApp()).post("/api/auth/logout");

    expect(response.status).toBe(204);
    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringMatching(/^token=;/)]),
    );
    expect(response.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
  });
});
