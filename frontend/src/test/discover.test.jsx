import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

const searchableEvents = [
  ...events,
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

async function renderDiscoverWithEvents(responseEvents = searchableEvents) {
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({
    data: { events: responseEvents },
  });

  render(<Discover />);
  await screen.findByText("Night Garden Sounds");

  return get;
}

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
    expect(
      within(screen.getByRole("article", { name: "Night Garden Sounds" }))
        .getByText("The Glasshouse"),
    ).toBeInTheDocument();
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

  it("filters events by a case-insensitive name query without another API request", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { events: searchableEvents },
    });
    const user = userEvent.setup();

    render(<Discover />);

    expect(await screen.findByText("Night Garden Sounds")).toBeInTheDocument();
    const search = screen.getByRole("searchbox", { name: /search events by name/i });
    await user.type(search, "NIGHT");

    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
    expect(screen.queryByText("Printmakers After Dark")).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("shows a helpful message when the name query has no matches", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { events: searchableEvents },
    });
    const user = userEvent.setup();

    render(<Discover />);

    expect(await screen.findByText("Night Garden Sounds")).toBeInTheDocument();
    const search = screen.getByRole("searchbox", { name: /search events by name/i });
    await user.type(search, "No Such Event");

    expect(
      screen.getByText("No events match your search. Try another name."),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("restores all events when search is cleared without changing the response array", async () => {
    const responseEvents = searchableEvents.map((event) => ({ ...event }));
    const originalEvents = responseEvents.map((event) => ({ ...event }));
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { events: responseEvents },
    });
    const user = userEvent.setup();

    render(<Discover />);

    expect(await screen.findByText("Night Garden Sounds")).toBeInTheDocument();
    const search = screen.getByRole("searchbox", { name: /search events by name/i });
    await user.type(search, "Night");
    expect(screen.queryByText("Printmakers After Dark")).not.toBeInTheDocument();

    await user.clear(search);

    expect(await screen.findByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
    expect(responseEvents).toEqual(originalEvents);
  });

  it("filters by category without mutating events or making another request", async () => {
    const responseEvents = searchableEvents.map((event) => ({ ...event }));
    const originalEvents = responseEvents.map((event) => ({ ...event }));
    const get = await renderDiscoverWithEvents(responseEvents);
    const user = userEvent.setup();
    const categoryFilter = screen.getByRole("combobox", {
      name: /filter events by category/i,
    });
    const artsOption = within(categoryFilter).getByRole("option", { name: "Arts" });

    await user.selectOptions(categoryFilter, artsOption);

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(responseEvents).toEqual(originalEvents);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("restores events from all categories when All categories is selected", async () => {
    await renderDiscoverWithEvents();
    const user = userEvent.setup();
    const categoryFilter = screen.getByRole("combobox", {
      name: /filter events by category/i,
    });

    await user.selectOptions(
      categoryFilter,
      within(categoryFilter).getByRole("option", { name: "Arts" }),
    );
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();

    await user.selectOptions(
      categoryFilter,
      within(categoryFilter).getByRole("option", { name: "All categories" }),
    );

    expect(screen.getByText("Night Garden Sounds")).toBeInTheDocument();
    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
  });

  it("combines category filtering with the event-name search", async () => {
    const get = await renderDiscoverWithEvents();
    const user = userEvent.setup();
    const categoryFilter = screen.getByRole("combobox", {
      name: /filter events by category/i,
    });
    const search = screen.getByRole("searchbox", { name: /search events by name/i });

    await user.type(search, "Print");
    await user.selectOptions(
      categoryFilter,
      within(categoryFilter).getByRole("option", { name: "Arts" }),
    );

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("shows a helpful no-results message when a category has no search matches", async () => {
    await renderDiscoverWithEvents();
    const user = userEvent.setup();
    const categoryFilter = screen.getByRole("combobox", {
      name: /filter events by category/i,
    });
    const search = screen.getByRole("searchbox", { name: /search events by name/i });

    await user.type(search, "Night");
    await user.selectOptions(
      categoryFilter,
      within(categoryFilter).getByRole("option", { name: "Arts" }),
    );

    expect(screen.getByText("No events match your search. Try another name."))
      .toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("provides dynamically derived venue options and filters events without another request", async () => {
    const responseEvents = searchableEvents.map((event) => ({ ...event }));
    const originalEvents = responseEvents.map((event) => ({ ...event }));
    const get = await renderDiscoverWithEvents(responseEvents);
    const user = userEvent.setup();
    const venueFilter = screen.getByRole("combobox", {
      name: /filter events by venue/i,
    });

    expect(venueFilter).toHaveValue("");
    expect(within(venueFilter).getByRole("option", { name: "All venues" }))
      .toBeInTheDocument();
    expect(within(venueFilter).getByRole("option", { name: "The Glasshouse" }))
      .toBeInTheDocument();
    expect(within(venueFilter).getByRole("option", { name: "Workshop Hall" }))
      .toBeInTheDocument();
    expect(within(venueFilter).queryByRole("option", { name: "Unlisted Venue" }))
      .not.toBeInTheDocument();

    await user.selectOptions(
      venueFilter,
      within(venueFilter).getByRole("option", { name: "Workshop Hall" }),
    );

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(responseEvents).toEqual(originalEvents);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("combines venue, category, and name filters using AND logic", async () => {
    const get = await renderDiscoverWithEvents();
    const user = userEvent.setup();
    const venueFilter = screen.getByRole("combobox", {
      name: /filter events by venue/i,
    });
    const categoryFilter = screen.getByRole("combobox", {
      name: /filter events by category/i,
    });
    const search = screen.getByRole("searchbox", { name: /search events by name/i });

    await user.type(search, "Print");
    await user.selectOptions(
      categoryFilter,
      within(categoryFilter).getByRole("option", { name: "Arts" }),
    );
    await user.selectOptions(
      venueFilter,
      within(venueFilter).getByRole("option", { name: "Workshop Hall" }),
    );

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("shows no results when the combined venue, category, and name filters do not match", async () => {
    await renderDiscoverWithEvents();
    const user = userEvent.setup();
    const venueFilter = screen.getByRole("combobox", {
      name: /filter events by venue/i,
    });
    const categoryFilter = screen.getByRole("combobox", {
      name: /filter events by category/i,
    });
    const search = screen.getByRole("searchbox", { name: /search events by name/i });

    await user.type(search, "Night");
    await user.selectOptions(
      categoryFilter,
      within(categoryFilter).getByRole("option", { name: "Arts" }),
    );
    await user.selectOptions(
      venueFilter,
      within(venueFilter).getByRole("option", { name: "Workshop Hall" }),
    );

    expect(screen.getByText("No events match your search. Try another name."))
      .toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("restores results for the active name and category filters when venue is cleared", async () => {
    const get = await renderDiscoverWithEvents();
    const user = userEvent.setup();
    const venueFilter = screen.getByRole("combobox", {
      name: /filter events by venue/i,
    });
    const categoryFilter = screen.getByRole("combobox", {
      name: /filter events by category/i,
    });
    const search = screen.getByRole("searchbox", { name: /search events by name/i });

    await user.type(search, "Print");
    await user.selectOptions(
      categoryFilter,
      within(categoryFilter).getByRole("option", { name: "Arts" }),
    );
    await user.selectOptions(
      venueFilter,
      within(venueFilter).getByRole("option", { name: "Workshop Hall" }),
    );
    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();

    await user.selectOptions(
      venueFilter,
      within(venueFilter).getByRole("option", { name: "All venues" }),
    );

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
  });
});
