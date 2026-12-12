import { act, render, screen, waitFor, within } from "@testing-library/react";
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

const booking = {
  _id: "booking-1",
  event: {
    _id: "event-1",
    name: "Winter Concert",
    date: "2099-01-15T20:00:00.000Z",
    venue: "Civic Hall",
  },
  bookedAt: "2098-12-20T13:45:00.000Z",
  tickets: 2,
  totalPrice: 91,
  status: "confirmed",
};

function openBookingsPage(bookings = [booking]) {
  window.history.pushState({}, "", "/bookings");
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({
    data: { bookings },
  });
  const post = vi.spyOn(apiClient, "post").mockResolvedValue({
    data: { booking: { ...booking, status: "cancelled" } },
  });

  render(<App />);
  return { get, post };
}

describe("My Bookings page", () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockResolvedValue({ user: signedInUser });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows an accessible loading state while bookings are requested", async () => {
    let resolveRequest;
    const request = new Promise((resolve) => {
      resolveRequest = resolve;
    });
    window.history.pushState({}, "", "/bookings");
    vi.spyOn(apiClient, "get").mockReturnValue(request);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/loading your bookings/i);
    });

    await act(async () => {
      resolveRequest({ data: { bookings: [booking] } });
      await request;
    });

    expect(await screen.findByText(booking.event.name)).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("fetches and displays event and booking details", async () => {
    const { get } = openBookingsPage();

    expect(await screen.findByRole("heading", { name: "Your bookings" })).toBeInTheDocument();
    expect(await screen.findByText("Winter Concert")).toBeInTheDocument();
    expect(screen.getByText("Civic Hall")).toBeInTheDocument();
    expect(screen.getByText("January 15, 2099 at 8:00 PM")).toBeInTheDocument();
    expect(screen.getByText("December 20, 2098")).toBeInTheDocument();
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("$91.00")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/bookings/me");
  });

  it("shows an inviting empty state when there are no bookings", async () => {
    openBookingsPage([]);

    expect(await screen.findByText(/you haven't booked any events yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /discover events/i })).toHaveAttribute(
      "href",
      "/discover",
    );
  });

  it("shows a helpful error when bookings cannot be loaded", async () => {
    window.history.pushState({}, "", "/bookings");
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("Network Error"));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't load your bookings/i);
  });

  it("shows cancellation only for confirmed bookings before the event starts", async () => {
    openBookingsPage([
      booking,
      { ...booking, _id: "booking-cancelled", status: "cancelled" },
      {
        ...booking,
        _id: "booking-past",
        event: { ...booking.event, _id: "event-past", date: "2000-01-15T20:00:00.000Z" },
      },
    ]);

    expect(await screen.findAllByText("Winter Concert")).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: /cancel booking/i })).toHaveLength(1);
  });

  it("does not offer cancellation when event timing is missing or invalid", async () => {
    openBookingsPage([
      { ...booking, _id: "booking-deleted-event", event: null },
      {
        ...booking,
        _id: "booking-undated-event",
        event: { ...booking.event, date: undefined },
      },
      {
        ...booking,
        _id: "booking-invalid-date",
        event: { ...booking.event, date: "not-a-date" },
      },
    ]);

    expect(await screen.findAllByText("Confirmed")).toHaveLength(3);
    expect(screen.queryByText("Event details unavailable")).not.toBeInTheDocument();
    expect(screen.queryByText("Venue to be announced")).not.toBeInTheDocument();
    expect(screen.queryByText("Date to be announced")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cancel booking/i }))
      .not.toBeInTheDocument();
  });

  it("cancels a booking and updates its status without refetching", async () => {
    const user = userEvent.setup();
    const { get, post } = openBookingsPage();

    const bookingCard = await screen.findByRole("article", { name: "Winter Concert" });
    await user.click(within(bookingCard).getByRole("button", { name: /cancel booking/i }));

    expect(post).toHaveBeenCalledWith("/api/bookings/booking-1/cancel");
    expect(await within(bookingCard).findByText("Cancelled")).toBeInTheDocument();
    expect(within(bookingCard).queryByRole("button", { name: /cancel booking/i }))
      .not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("shows a useful message and leaves the booking confirmed when cancellation fails", async () => {
    const user = userEvent.setup();
    const { post } = openBookingsPage();
    post.mockRejectedValueOnce(new Error("Cancellation failed"));

    const bookingCard = await screen.findByRole("article", { name: "Winter Concert" });
    await user.click(within(bookingCard).getByRole("button", { name: /cancel booking/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't cancel this booking/i);
    expect(within(bookingCard).getByText("Confirmed")).toBeInTheDocument();
  });

  it("shows My Bookings navigation to signed-in users", async () => {
    openBookingsPage();

    const navigation = await screen.findByRole("navigation", { name: /main navigation/i });
    expect(within(navigation).getByRole("link", { name: /my bookings/i })).toHaveAttribute(
      "href",
      "/bookings",
    );
  });
});
