import { StrictMode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";
import { apiClient } from "../api/axios.js";
import { getCurrentUser, login, logout, register } from "../api/authApi.js";

vi.mock("../api/authApi.js", () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

const signedInUser = {
  id: "user-1",
  name: "Alex Morgan",
  email: "alex@example.com",
  role: "USER",
};

const adminUser = {
  id: "admin-1",
  name: "Taylor Admin",
  email: "taylor@example.com",
  role: "ADMIN",
};

const upcomingEvent = {
  _id: "event-login-1",
  name: "Welcome Night Live",
  venue: "The Glasshouse",
  category: "Music",
  date: "2099-01-15T20:00:00.000Z",
  ticketPrice: 32,
  seatsAvailable: 40,
};

async function openLoginForm() {
  const user = userEvent.setup();
  window.history.pushState({}, "", "/login");
  render(<App />);
  await screen.findByRole("heading", { name: /good to see you/i });
  return user;
}

describe("authentication", () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockRejectedValue(new Error("Authentication required"));
    login.mockReset();
    logout.mockReset().mockResolvedValue(undefined);
    register.mockReset().mockResolvedValue({ user: signedInUser });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates required credentials and email format before login", async () => {
    const user = await openLoginForm();
    const email = screen.getByLabelText(/email address/i);
    const password = screen.getByLabelText(/^password$/i);

    expect(email).toBeRequired();
    expect(password).toBeRequired();
    expect(email).toHaveAttribute("type", "email");

    await user.type(email, "not-an-email");
    await user.type(password, "password123");
    expect(email).toBeInvalid();

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(login).not.toHaveBeenCalled();
  });

  it.each([signedInUser, adminUser])(
    "redirects a $role to Discover and shows their account details after login",
    async (account) => {
      const user = await openLoginForm();
      const get = vi.spyOn(apiClient, "get").mockResolvedValue({
        data: { events: [upcomingEvent] },
      });
      login.mockResolvedValueOnce({ user: account });

      await user.type(screen.getByLabelText(/email address/i), account.email);
      await user.type(screen.getByLabelText(/^password$/i), "password123");
      await user.click(screen.getByRole("button", { name: /sign in/i }));

      expect(login).toHaveBeenCalledWith({ email: account.email, password: "password123" });
      expect(await screen.findByRole("heading", { name: "Discover events" }))
        .toBeInTheDocument();
      expect(window.location.pathname).toBe("/discover");
      expect(get).toHaveBeenCalledWith("/api/events");
      expect(await screen.findByRole("article", { name: upcomingEvent.name }))
        .toBeInTheDocument();
      expect(screen.queryByText(/you’re in/i)).not.toBeInTheDocument();
      expect(screen.getByText(account.name)).toBeInTheDocument();
      expect(window.localStorage.length).toBe(0);
      expect(window.sessionStorage.length).toBe(0);

      const accountMenu = screen.getByRole("button", {
        name: `Open account menu for ${account.name}`,
      });
      await user.click(accountMenu);
      expect(screen.getByText(account.email)).toBeInTheDocument();
      expect(screen.getByText(account.role === "ADMIN" ? "Administrator" : "Attendee"))
        .toBeInTheDocument();
      expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();

      const navigation = screen.getByRole("navigation", { name: /main navigation/i });
      if (account.role === "ADMIN") {
        expect(navigation).toHaveTextContent("Manage events");
      } else {
        expect(navigation).not.toHaveTextContent("Manage events");
      }
    },
  );

  it("shows a clear error when login fails", async () => {
    login.mockRejectedValueOnce(new Error("Invalid email or password"));
    const user = await openLoginForm();

    await user.type(screen.getByLabelText(/email address/i), signedInUser.email);
    await user.type(screen.getByLabelText(/^password$/i), "wrong-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Invalid email or password");
  });

  it("restores a session from the current-user endpoint on startup", async () => {
    getCurrentUser.mockResolvedValueOnce({ user: signedInUser });
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { events: [upcomingEvent] },
    });
    window.history.pushState({}, "", "/");
    const user = userEvent.setup();

    render(<App />);

    expect(await screen.findByRole("heading", { name: "Discover events" }))
      .toBeInTheDocument();
    expect(window.location.pathname).toBe("/discover");
    expect(screen.getByText(signedInUser.name)).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/events");
    expect(await screen.findByRole("article", { name: upcomingEvent.name }))
      .toBeInTheDocument();
    expect(getCurrentUser).toHaveBeenCalledWith();
    await user.click(screen.getByRole("button", {
      name: `Open account menu for ${signedInUser.name}`,
    }));
    expect(screen.getByText(signedInUser.email)).toBeInTheDocument();
  });

  it("requests session restoration only once when mounted under StrictMode", async () => {
    getCurrentUser.mockResolvedValue({ user: signedInUser });
    vi.spyOn(apiClient, "get").mockResolvedValue({ data: { events: [upcomingEvent] } });
    window.history.pushState({}, "", "/");

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    expect(await screen.findByRole("heading", { name: "Discover events" }))
      .toBeInTheDocument();
    expect(screen.getByText(signedInUser.name)).toBeInTheDocument();
    expect(await screen.findByRole("article", { name: upcomingEvent.name }))
      .toBeInTheDocument();
    expect(getCurrentUser).toHaveBeenCalledTimes(1);
  });

  it("shows session restoration errors other than an unauthenticated response", async () => {
    getCurrentUser.mockRejectedValueOnce({
      response: {
        status: 304,
        data: { error: { message: "Session response was unexpectedly cached" } },
      },
      message: "Request failed with status code 304",
    });

    render(<App />);

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Session response was unexpectedly cached");
  });

  it("logs out through the API and returns to the public landing page", async () => {
    getCurrentUser.mockResolvedValueOnce({ user: signedInUser });
    window.history.pushState({}, "", "/discover");
    vi.spyOn(apiClient, "get").mockResolvedValue({ data: { events: [upcomingEvent] } });
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole("heading", { name: "Discover events" });
    await user.click(screen.getByRole("button", {
      name: `Open account menu for ${signedInUser.name}`,
    }));
    await user.click(screen.getByRole("button", { name: /sign out/i }));

    expect(logout).toHaveBeenCalledWith();
    expect(await screen.findByRole("heading", { name: /make room for what moves you/i }))
      .toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  it("navigates to registration and returns to login after creating an account", async () => {
    const user = await openLoginForm();

    await user.click(screen.getByRole("link", { name: /create account/i }));
    expect(await screen.findByRole("heading", { name: /make room for more/i }))
      .toBeInTheDocument();

    await user.type(screen.getByLabelText(/your name/i), "Alex Morgan");
    await user.type(screen.getByLabelText(/email address/i), signedInUser.email);
    await user.type(screen.getByLabelText(/^password$/i), "password123");
    await user.click(screen.getByRole("button", { name: /create my account/i }));

    expect(register).toHaveBeenCalledWith({
      name: "Alex Morgan",
      email: signedInUser.email,
      password: "password123",
    });
    expect(await screen.findByRole("heading", { name: /good to see you/i }))
      .toBeInTheDocument();
    expect(screen.getByRole("status"))
      .toHaveTextContent("Account created. Sign in to continue.");
  });
});
