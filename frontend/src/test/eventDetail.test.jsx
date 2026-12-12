import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";
import { apiClient } from "../api/axios.js";
import { getCurrentUser } from "../api/authApi.js";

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

const event = {
  _id: "event-1",
  name: "Night Garden Sounds",
  venue: "The Glasshouse",
  category: "Music",
  date: "2099-01-15T20:00:00.000Z",
  ticketPrice: 32.5,
  seatsAvailable: 84,
};

function openEventPage(eventData = event) {
  window.history.pushState({}, "", `/events/${eventData._id}`);
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({
    data: { event: eventData },
  });
  const post = vi.spyOn(apiClient, "post").mockResolvedValue({
    data: { booking: { _id: "booking-1", tickets: 1, status: "confirmed" } },
  });

  render(<App />);
  return { get, post };
}

describe("Event detail page", () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockResolvedValue({ user: signedInUser });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches the selected event and displays its details", async () => {
    const { get } = openEventPage();

    expect(await screen.findByRole("heading", { name: event.name })).toBeInTheDocument();
    expect(screen.getByText(event.venue)).toBeInTheDocument();
    expect(screen.getByText(event.category)).toBeInTheDocument();
    expect(screen.getByText("January 15, 2099 at 8:00 PM")).toBeInTheDocument();
    expect(screen.getAllByText("$32.50")).toHaveLength(2);
    expect(screen.getAllByText("84 seats available")).toHaveLength(2);
    expect(get).toHaveBeenCalledWith("/api/events/event-1");
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("provides a route from Discover to the selected event detail page", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/discover");
    const get = vi.spyOn(apiClient, "get").mockImplementation((path) => (
      path === "/api/events"
        ? Promise.resolve({ data: { events: [event] } })
        : Promise.resolve({ data: { event } })
    ));

    render(<App />);

    await screen.findByRole("article", { name: event.name });
    await user.click(await screen.findByRole("link", { name: /explore event/i }));

    expect(await screen.findByRole("heading", { name: event.name })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/events/event-1");
  });

  it("shows a loading status while the event request is pending", async () => {
    let resolveRequest;
    const request = new Promise((resolve) => {
      resolveRequest = resolve;
    });
    window.history.pushState({}, "", `/events/${event._id}`);
    vi.spyOn(apiClient, "get").mockReturnValue(request);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/loading event/i);
    });

    await act(async () => {
      resolveRequest({ data: { event } });
      await request;
    });

    expect(await screen.findByRole("heading", { name: event.name })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("calculates the selected ticket total and submits that quantity", async () => {
    const user = userEvent.setup();
    const { post } = openEventPage();
    await screen.findByRole("heading", { name: event.name });

    const quantity = screen.getByRole("spinbutton", { name: /ticket quantity/i });
    await user.clear(quantity);
    await user.type(quantity, "2");

    expect(screen.getByText("$65.00", { exact: false })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /book tickets/i }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith("/api/events/event-1/book", { tickets: 2 });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(/booking confirmed/i);
  });

  it.each([
    ["sold out", { seatsAvailable: 0 }],
    ["already started", { date: "2000-01-15T20:00:00.000Z" }],
  ])("disables booking when the event is %s", async (_condition, changes) => {
    openEventPage({ ...event, ...changes });

    expect(await screen.findByRole("heading", { name: event.name })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sold out|book tickets/i })).toBeDisabled();
  });

  it("shows a useful error when loading the event fails", async () => {
    window.history.pushState({}, "", `/events/${event._id}`);
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("Network Error"));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't load this event/i);
  });

  it("shows a useful error when booking fails", async () => {
    const user = userEvent.setup();
    const { post } = openEventPage();
    post.mockRejectedValueOnce({
      response: { data: { error: { message: "Not enough seats available" } } },
    });

    await screen.findByRole("heading", { name: event.name });
    await user.click(screen.getByRole("button", { name: /book tickets/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't complete your booking/i);
  });
});
