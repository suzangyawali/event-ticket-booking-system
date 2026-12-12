import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/axios.js";
import { getCurrentUser, login, logout } from "../api/authApi.js";

describe("authentication API client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends cookies with API requests", () => {
    expect(apiClient.defaults.withCredentials).toBe(true);
  });

  it("posts login credentials to the backend and returns its response body", async () => {
    const responseBody = { user: { id: "user-1" } };
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: responseBody });

    await expect(login({ email: "alex@example.com", password: "password123" }))
      .resolves.toEqual(responseBody);

    expect(post).toHaveBeenCalledWith("/api/auth/login", {
      email: "alex@example.com",
      password: "password123",
    });
  });

  it("uses the current-user and logout authentication endpoints", async () => {
    const currentUser = { user: { id: "user-1", role: "USER" } };
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: currentUser });
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ status: 204 });

    await expect(getCurrentUser()).resolves.toEqual(currentUser);
    await expect(logout()).resolves.toMatchObject({ status: 204 });

    expect(get).toHaveBeenCalledWith("/api/auth/me");
    expect(post).toHaveBeenCalledWith("/api/auth/logout");
  });
});
