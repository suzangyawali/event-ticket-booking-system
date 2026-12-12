import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { EventCard } from "../components/events/EventCard.jsx";

const event = {
  _id: "event-1",
  eventCode: "MUSIC-101",
  name: "Night Garden Sounds",
  venue: "The Glasshouse",
  category: "Music",
  date: "2027-05-14T12:00:00.000Z",
  ticketPrice: 32.5,
  seatsAvailable: 84,
};

describe("EventCard", () => {
  it("displays the event name, venue, category, date, and ticket price", () => {
    render(<MemoryRouter><EventCard event={event} /></MemoryRouter>);

    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
    expect(screen.getByText("The Glasshouse")).toBeInTheDocument();
    expect(screen.getByText("Music")).toBeInTheDocument();
    expect(screen.getByText("May 14, 2027")).toBeInTheDocument();
    expect(screen.getByText("$32.50")).toBeInTheDocument();
  });

  it("shows clear fallbacks when optional event details are missing or invalid", () => {
    render(
      <EventCard
        event={{
          name: "Quiet River Walk",
          venue: " ",
          category: "",
          date: "not-a-date",
          ticketPrice: null,
        }}
      />,
    );

    expect(screen.getByText("Quiet River Walk")).toBeInTheDocument();
    expect(screen.getByText("Venue to be announced")).toBeInTheDocument();
    expect(screen.getByText("Category to be announced")).toBeInTheDocument();
    expect(screen.getByText("Date to be announced")).toBeInTheDocument();
    expect(screen.getByText("Price to be announced")).toBeInTheDocument();
  });
});
