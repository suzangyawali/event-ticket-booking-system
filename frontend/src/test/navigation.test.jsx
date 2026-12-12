import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";
import { getCurrentUser } from "../api/authApi.js";

vi.mock("../api/authApi.js", () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

describe("signed-out navigation", () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockRejectedValue({ response: { status: 401 } });
  });

  it("shows links to discover events, log in, and create an account", async () => {
    render(<App />);

    const navigation = await screen.findByRole("navigation", {
      name: /main navigation/i,
    });

    expect(screen.getByRole("link", { name: "Discover", within: navigation }))
      .toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Log in", within: navigation }))
      .toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Create account", within: navigation }))
      .toHaveAttribute("href", "/register");
  });
});
