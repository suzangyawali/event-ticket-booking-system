import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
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

const dateRangeEvents = [
  {
    ...searchableEvents[0],
    _id: "event-before-range",
    name: "Before the Range",
    date: "2027-05-13T23:59:59.999Z",
  },
  {
    ...searchableEvents[0],
    _id: "event-start-boundary",
    name: "Start Boundary Gathering",
    date: "2027-05-14T00:00:00.000Z",
  },
  {
    ...searchableEvents[1],
    _id: "event-inside-range",
    name: "Inside the Range",
    date: "2027-05-17T12:00:00.000Z",
  },
  {
    ...searchableEvents[1],
    _id: "event-end-boundary",
    name: "End Boundary Workshop",
    date: "2027-05-20T23:59:59.999Z",
  },
  {
    ...searchableEvents[1],
    _id: "event-after-range",
    name: "After the Range",
    date: "2027-05-21T00:00:00.000Z",
  },
];

const priceRangeEvents = [
  {
    ...searchableEvents[0],
    _id: "event-below-price-range",
    name: "Below the Price Range",
    ticketPrice: 17.99,
  },
  {
    ...searchableEvents[1],
    _id: "event-minimum-price-boundary",
    name: "Minimum Price Gathering",
    ticketPrice: 18,
  },
  {
    ...searchableEvents[0],
    _id: "event-middle-price-range",
    name: "Midrange Concert",
    ticketPrice: 25,
  },
  {
    ...searchableEvents[0],
    _id: "event-maximum-price-boundary",
    name: "Maximum Price Concert",
    ticketPrice: 32.5,
  },
  {
    ...searchableEvents[1],
    _id: "event-above-price-range",
    name: "Above the Price Range",
    ticketPrice: 32.51,
  },
];

async function renderDiscoverWithEvents(responseEvents = searchableEvents) {
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({
    data: { events: responseEvents },
  });

  render(<MemoryRouter><Discover /></MemoryRouter>);
  await screen.findByText(responseEvents[0].name);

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

    render(<MemoryRouter><Discover /></MemoryRouter>);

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

    render(<MemoryRouter><Discover /></MemoryRouter>);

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

    render(<MemoryRouter><Discover /></MemoryRouter>);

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

    render(<MemoryRouter><Discover /></MemoryRouter>);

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

    render(<MemoryRouter><Discover /></MemoryRouter>);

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

    render(<MemoryRouter><Discover /></MemoryRouter>);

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

    render(<MemoryRouter><Discover /></MemoryRouter>);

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

  it("shows accessible start and end date controls and filters inclusively within the range", async () => {
    await renderDiscoverWithEvents(dateRangeEvents);
    const startDate = screen.getByLabelText("Start date");
    const endDate = screen.getByLabelText("End date");

    fireEvent.change(startDate, { target: { value: "2027-05-14" } });
    fireEvent.change(endDate, { target: { value: "2027-05-20" } });

    expect(screen.getByText("Start Boundary Gathering")).toBeInTheDocument();
    expect(screen.getByText("Inside the Range")).toBeInTheDocument();
    expect(screen.getByText("End Boundary Workshop")).toBeInTheDocument();
    expect(screen.queryByText("Before the Range")).not.toBeInTheDocument();
    expect(screen.queryByText("After the Range")).not.toBeInTheDocument();
  });

  it("filters using only a start date or only an end date", async () => {
    await renderDiscoverWithEvents(dateRangeEvents);
    const startDate = screen.getByLabelText("Start date");
    const endDate = screen.getByLabelText("End date");

    fireEvent.change(startDate, { target: { value: "2027-05-17" } });

    expect(screen.queryByText("Before the Range")).not.toBeInTheDocument();
    expect(screen.queryByText("Start Boundary Gathering")).not.toBeInTheDocument();
    expect(screen.getByText("Inside the Range")).toBeInTheDocument();
    expect(screen.getByText("End Boundary Workshop")).toBeInTheDocument();

    fireEvent.change(startDate, { target: { value: "" } });
    fireEvent.change(endDate, { target: { value: "2027-05-17" } });

    expect(screen.getByText("Before the Range")).toBeInTheDocument();
    expect(screen.getByText("Start Boundary Gathering")).toBeInTheDocument();
    expect(screen.getByText("Inside the Range")).toBeInTheDocument();
    expect(screen.queryByText("End Boundary Workshop")).not.toBeInTheDocument();
    expect(screen.queryByText("After the Range")).not.toBeInTheDocument();
  });

  it("combines date, name, category, and venue filters using AND logic", async () => {
    const get = await renderDiscoverWithEvents(searchableEvents);
    const user = userEvent.setup();

    await user.type(screen.getByRole("searchbox", { name: /search events by name/i }), "Print");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by category/i }),
      "Arts",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by venue/i }),
      "Workshop Hall",
    );
    fireEvent.change(screen.getByLabelText("Start date"), {
      target: { value: "2027-05-20" },
    });
    fireEvent.change(screen.getByLabelText("End date"), {
      target: { value: "2027-05-20" },
    });

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("shows no results for unmatched dates and clearing dates restores other filtered results", async () => {
    const responseEvents = searchableEvents.map((event) => ({ ...event }));
    const originalEvents = responseEvents.map((event) => ({ ...event }));
    const get = await renderDiscoverWithEvents(responseEvents);
    const user = userEvent.setup();

    await user.type(screen.getByRole("searchbox", { name: /search events by name/i }), "Print");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by category/i }),
      "Arts",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by venue/i }),
      "Workshop Hall",
    );
    fireEvent.change(screen.getByLabelText("Start date"), {
      target: { value: "2027-05-21" },
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "No events match your filters. Try adjusting your search or filters.",
    );
    expect(screen.queryAllByRole("article")).toHaveLength(0);

    fireEvent.change(screen.getByLabelText("Start date"), {
      target: { value: "" },
    });

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(responseEvents).toEqual(originalEvents);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("provides accessible minimum and maximum price controls and includes range boundaries", async () => {
    await renderDiscoverWithEvents(priceRangeEvents);
    const minimumPrice = screen.getByLabelText("Minimum ticket price");
    const maximumPrice = screen.getByLabelText("Maximum ticket price");

    expect(minimumPrice).toHaveAttribute("type", "number");
    expect(maximumPrice).toHaveAttribute("type", "number");
    fireEvent.change(minimumPrice, { target: { value: "18" } });
    fireEvent.change(maximumPrice, { target: { value: "32.5" } });

    expect(screen.getByText("Minimum Price Gathering")).toBeInTheDocument();
    expect(screen.getByText("Midrange Concert")).toBeInTheDocument();
    expect(screen.getByText("Maximum Price Concert")).toBeInTheDocument();
    expect(screen.queryByText("Below the Price Range")).not.toBeInTheDocument();
    expect(screen.queryByText("Above the Price Range")).not.toBeInTheDocument();
  });

  it("filters using only a minimum price or only a maximum price", async () => {
    await renderDiscoverWithEvents(priceRangeEvents);
    const minimumPrice = screen.getByLabelText("Minimum ticket price");
    const maximumPrice = screen.getByLabelText("Maximum ticket price");

    fireEvent.change(minimumPrice, { target: { value: "25" } });

    expect(screen.queryByText("Below the Price Range")).not.toBeInTheDocument();
    expect(screen.queryByText("Minimum Price Gathering")).not.toBeInTheDocument();
    expect(screen.getByText("Midrange Concert")).toBeInTheDocument();
    expect(screen.getByText("Maximum Price Concert")).toBeInTheDocument();
    expect(screen.getByText("Above the Price Range")).toBeInTheDocument();

    fireEvent.change(minimumPrice, { target: { value: "" } });
    fireEvent.change(maximumPrice, { target: { value: "25" } });

    expect(screen.getByText("Below the Price Range")).toBeInTheDocument();
    expect(screen.getByText("Minimum Price Gathering")).toBeInTheDocument();
    expect(screen.getByText("Midrange Concert")).toBeInTheDocument();
    expect(screen.queryByText("Maximum Price Concert")).not.toBeInTheDocument();
    expect(screen.queryByText("Above the Price Range")).not.toBeInTheDocument();
  });

  it("combines price filtering with name, category, venue, and date filters", async () => {
    const get = await renderDiscoverWithEvents(searchableEvents);
    const user = userEvent.setup();

    await user.type(screen.getByRole("searchbox", { name: /search events by name/i }), "Print");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by category/i }),
      "Arts",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by venue/i }),
      "Workshop Hall",
    );
    fireEvent.change(screen.getByLabelText("Start date"), {
      target: { value: "2027-05-20" },
    });
    fireEvent.change(screen.getByLabelText("End date"), {
      target: { value: "2027-05-20" },
    });
    fireEvent.change(screen.getByLabelText("Minimum ticket price"), {
      target: { value: "18" },
    });
    fireEvent.change(screen.getByLabelText("Maximum ticket price"), {
      target: { value: "18" },
    });

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("shows no results for unmatched prices and clearing price bounds restores the other filters", async () => {
    const responseEvents = searchableEvents.map((event) => ({ ...event }));
    const originalEvents = responseEvents.map((event) => ({ ...event }));
    const get = await renderDiscoverWithEvents(responseEvents);
    const user = userEvent.setup();

    await user.type(screen.getByRole("searchbox", { name: /search events by name/i }), "Print");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by category/i }),
      "Arts",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: /filter events by venue/i }),
      "Workshop Hall",
    );
    fireEvent.change(screen.getByLabelText("Start date"), {
      target: { value: "2027-05-20" },
    });
    fireEvent.change(screen.getByLabelText("End date"), {
      target: { value: "2027-05-20" },
    });
    fireEvent.change(screen.getByLabelText("Minimum ticket price"), {
      target: { value: "30" },
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "No events match your filters. Try adjusting your search or filters.",
    );
    expect(screen.queryAllByRole("article")).toHaveLength(0);

    fireEvent.change(screen.getByLabelText("Minimum ticket price"), {
      target: { value: "" },
    });

    expect(screen.getByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(responseEvents).toEqual(originalEvents);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("initializes the category filter from the URL category query parameter", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { events: searchableEvents },
    });

    render(
      <MemoryRouter initialEntries={["/discover?category=Arts"]}>
        <Discover />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Printmakers After Dark")).toBeInTheDocument();
    expect(screen.queryByText("Night Garden Sounds")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /filter events by category/i })).toHaveValue("Arts");
  });
});
