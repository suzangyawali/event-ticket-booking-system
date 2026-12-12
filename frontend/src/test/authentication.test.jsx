import { StrictMode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";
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

async function openLoginForm() {
  const user = userEvent.setup();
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

  it("logs in successfully and displays the authenticated user", async () => {
    const user = await openLoginForm();
    login.mockResolvedValueOnce({ user: signedInUser });

    await user.type(screen.getByLabelText(/email address/i), signedInUser.email);
    await user.type(screen.getByLabelText(/^password$/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(login).toHaveBeenCalledWith({
      email: signedInUser.email,
      password: "password123",
    });
    expect(await screen.findByRole("heading", { name: /you’re in, alex morgan/i }))
      .toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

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
    getCurrentUser.mockResolvedValueOnce({
      user: { id: "user-1", role: "USER" },
    });

    render(<App />);

    expect(await screen.findByRole("heading", { name: /you’re signed in/i }))
      .toBeInTheDocument();
    expect(screen.getByText("user-1 · USER")).toBeInTheDocument();
    expect(getCurrentUser).toHaveBeenCalledWith();
  });

  it("requests session restoration only once when mounted under StrictMode", async () => {
    getCurrentUser.mockResolvedValue({
      user: { id: "user-1", role: "USER" },
    });

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    expect(await screen.findByRole("heading", { name: /you’re signed in/i }))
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

  it("logs out through the API and returns to the login form", async () => {
    getCurrentUser.mockResolvedValueOnce({ user: signedInUser });
    window.history.pushState({}, "", "/register");
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole("heading", { name: /you’re in, alex morgan/i });
    await user.click(screen.getByRole("button", { name: /sign out/i }));

    expect(logout).toHaveBeenCalledWith();
    expect(await screen.findByRole("heading", { name: /good to see you/i }))
      .toBeInTheDocument();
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
