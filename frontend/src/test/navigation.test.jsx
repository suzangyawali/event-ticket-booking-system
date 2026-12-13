import { render, screen, within } from "@testing-library/react";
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

  it("shows section links and account actions on the public landing page", async () => {
    render(<App />);

    const navigation = await screen.findByRole("navigation", {
      name: /main navigation/i,
    });
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("landing-site-header");

    expect(within(navigation).getByRole("link", { name: "Discover" }))
      .toHaveAttribute("href", "#top");
    expect(within(navigation).getByRole("link", { name: "Categories" }))
      .toHaveAttribute("href", "#moods");
    expect(within(navigation).getByRole("link", { name: "My bookings" }))
      .toHaveAttribute("href", "/bookings");
    expect(within(header).getByRole("link", { name: "Log in" }))
      .toHaveAttribute("href", "/login");
    expect(within(header).getByRole("link", { name: "Create account" }))
      .toHaveAttribute("href", "/register");
  });
});
