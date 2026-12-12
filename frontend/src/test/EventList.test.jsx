import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { EventList } from "../components/events/EventList.jsx";

const events = [
  {
    _id: "event-1",
    eventCode: "MUSIC-101",
    name: "Night Garden Sounds",
    venue: "The Glasshouse",
    category: "Music",
    date: "2027-05-14T19:30:00.000Z",
    ticketPrice: 32,
    seatsAvailable: 84,
  },
  {
    _id: "event-2",
    eventCode: "ART-202",
    name: "Printmakers After Dark",
    venue: "Workshop Hall",
    category: "Arts",
    date: "2027-05-20T18:00:00.000Z",
    ticketPrice: 18,
    seatsAvailable: 26,
  },
];

describe("EventList", () => {
  it("displays the names and venues of events supplied through props", () => {
    render(<MemoryRouter><EventList events={events} /></MemoryRouter>);

    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
    expect(screen.getByText("The Glasshouse")).toBeInTheDocument();
    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.getByText("Workshop Hall")).toBeInTheDocument();
  });

  it("renders multiple events with their complete EventCard details", () => {
    render(<MemoryRouter><EventList events={events} /></MemoryRouter>);

    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
    expect(screen.getByText("The Glasshouse")).toBeInTheDocument();
    expect(screen.getByText("Music")).toBeInTheDocument();
    expect(screen.getByText("May 14, 2027")).toBeInTheDocument();
    expect(screen.getByText("$32.00")).toBeInTheDocument();

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.getByText("Workshop Hall")).toBeInTheDocument();
    expect(screen.getByText("Arts")).toBeInTheDocument();
    expect(screen.getByText("May 20, 2027")).toBeInTheDocument();
    expect(screen.getByText("$18.00")).toBeInTheDocument();
  });
});
