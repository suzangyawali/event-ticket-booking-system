import { render, screen } from "@testing-library/react";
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
});
