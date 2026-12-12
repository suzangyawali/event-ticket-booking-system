import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/axios.js";
import Discover from "../pages/Discover.jsx";

const events = [
  {
    _id: "event-1",
    eventCode: "MUSIC-101",
    name: "Night Garden Sounds",
    venue: "The Glasshouse",
    category: "Music",
    date: "2027-05-14T12:00:00.000Z",
    ticketPrice: 32.5,
    seatsAvailable: 84,
  },
];

describe("Discover page", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches events from the backend and displays them through the event list", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { events },
    });

    render(<Discover />);

    expect(await screen.findByText("Night Garden Sounds")).toBeInTheDocument();
    expect(screen.getByText("The Glasshouse")).toBeInTheDocument();
    expect(screen.getByText("Music")).toBeInTheDocument();
    expect(screen.getByText("May 14, 2027")).toBeInTheDocument();
    expect(screen.getByText("$32.50")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/events");
  });

  it("shows loading while events are pending and removes it after they render", async () => {
    let resolveRequest;
    const request = new Promise((resolve) => {
      resolveRequest = resolve;
    });
    vi.spyOn(apiClient, "get").mockReturnValue(request);

    render(<Discover />);

    expect(screen.getByRole("status")).toHaveTextContent(/loading events/i);

    await act(async () => {
      resolveRequest({ data: { events } });
      await request;
    });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
  });

  it("shows a helpful message when the backend returns no events", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { events: [] },
    });

    render(<Discover />);

    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(
      screen.getByText("No upcoming events right now. Check back soon for new listings."),
    ).toBeInTheDocument();
  });

  it("shows an error message after the event request fails", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("Network Error"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(<Discover />);

    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    expect(
      screen.queryByText("No upcoming events right now. Check back soon for new listings."),
    ).not.toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn't load events. Please try again.",
    );
  });
});
