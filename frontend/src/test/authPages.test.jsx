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

describe("Login and Create Account presentation", () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockRejectedValue({ response: { status: 401 } });
  });

  it.each([
    ["/login", "Good to see you.", "Create an account"],
    ["/register", "Make room for more.", "Log in"],
  ])("shows the shared branded layout and account link on %s", async (path, heading, linkName) => {
    window.history.pushState({}, "", path);
    render(<App />);

    await screen.findByRole("heading", { name: heading });
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { name: heading })).toBeInTheDocument();
    expect(within(main).getByRole("complementary", { name: /fora event inspiration/i }))
      .toBeInTheDocument();
    expect(within(main).getByRole("link", { name: linkName })).toHaveAttribute(
      "href",
      path === "/login" ? "/register" : "/login",
    );
  });
});
