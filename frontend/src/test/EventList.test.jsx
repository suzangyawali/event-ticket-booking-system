import { render, screen } from "@testing-library/react";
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
    render(<EventList events={events} />);

    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
    expect(screen.getByText("The Glasshouse")).toBeInTheDocument();
    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.getByText("Workshop Hall")).toBeInTheDocument();
  });
});
