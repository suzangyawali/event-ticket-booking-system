import { beforeEach, describe, expect, it } from "@jest/globals";
import {
    ConflictError,
    UnauthorizedError,
    ValidationError,
} from "../../src/errors/AppError.js";
import { AuthService } from "../../src/services/AuthService.js";

class FakeUserRepository {
  constructor() {
    this.users = [];
  }

  async findByEmail(email) {
    return this.users.find((user) => user.email === email) ?? null;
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
const fakeTokens = {
  sign: ({ sub, role }) => `token-for-${sub}-${role}`,
};

describe("AuthService", () => {
  let repo;
  let service;
  const valid = { name: "Asha", email: "asha@example.com", password: "password123" };

  beforeEach(() => {
    repo = new FakeUserRepository();
    service = new AuthService(repo, fakeHasher, fakeTokens);
  });

  describe("register", () => {
    it("creates a USER with a hashed password and hides the hash", async () => {
      const result = await service.register(valid);
      expect(result).toMatchObject({ name: "Asha", email: "asha@example.com", role: "USER" });
      expect(result).not.toHaveProperty("passwordHash");
      expect(repo.users[0].passwordHash).toBe("hashed:password123");
    });

    it("normalises email to lower case", async () => {
      await service.register({ ...valid, email: "ASHA@Example.com" });
      expect(repo.users[0].email).toBe("asha@example.com");
    });

    it("rejects a duplicate email with ConflictError", async () => {
      await service.register(valid);
      await expect(service.register(valid)).rejects.toBeInstanceOf(ConflictError);
    });

    it.each([
      ["invalid email", { ...valid, email: "not-an-email" }],
      ["short password", { ...valid, password: "short" }],
      ["empty name", { ...valid, name: "  " }],
    ])("rejects %s with ValidationError", async (_label, input) => {
      await expect(service.register(input)).rejects.toBeInstanceOf(ValidationError);
      expect(repo.users).toHaveLength(0);
    });
  });

  describe("login", () => {
    beforeEach(async () => {
      await service.register(valid);
    });

    it("returns a token and public user for correct credentials", async () => {
      const result = await service.login(valid.email, valid.password);
      expect(result.token).toBe("token-for-1-USER");
      expect(result.user).not.toHaveProperty("passwordHash");
    });

    it("rejects a wrong password with UnauthorizedError", async () => {
      await expect(service.login(valid.email, "wrong-password")).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it("gives the same error for an unknown email", async () => {
      await expect(service.login("nobody@example.com", "whatever123")).rejects.toBeInstanceOf(UnauthorizedError);
    });
  });
});
