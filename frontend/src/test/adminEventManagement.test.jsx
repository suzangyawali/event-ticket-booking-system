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

const admin = {
  id: "admin-1",
  name: "Ari Admin",
  email: "ari@example.com",
  role: "ADMIN",
};

const user = {
  id: "user-1",
  name: "Alex Morgan",
  email: "alex@example.com",
  role: "USER",
};

const event = {
  _id: "event-1",
  eventCode: "EVT-2099-001",
  name: "Winter Concert",
  venue: "Civic Hall",
  category: "Music",
  date: "2099-01-15T20:00:00.000Z",
  ticketPrice: 45.5,
  seatsAvailable: 120,
};

const pastEvent = {
  ...event,
  _id: "event-past",
  eventCode: "EVT-2020-001",
  name: "Archive Concert",
  venue: "Archive Hall",
  date: "2020-01-15T20:00:00.000Z",
  ticketPrice: 12,
  seatsAvailable: 35,
};

function openAdminPage(events = [event]) {
  window.history.pushState({}, "", "/admin/events");
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { events } });
  const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { event } });
  const put = vi.spyOn(apiClient, "put").mockResolvedValue({ data: { event } });
  const remove = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: null });

  render(<App />);
  return { get, post, put, remove };
}

async function fillEventForm(form, values = event) {
  const userInput = userEvent.setup();
  await userInput.type(within(form).getByLabelText("Event code"), values.eventCode);
  await userInput.type(within(form).getByLabelText("Event name"), values.name);
  await userInput.type(within(form).getByLabelText("Venue"), values.venue);
  await userInput.type(within(form).getByLabelText("Category"), values.category);
  await userInput.type(within(form).getByLabelText("Date and time"), "2099-01-15T12:00");
  await userInput.type(within(form).getByLabelText("Ticket price"), String(values.ticketPrice));
  await userInput.type(within(form).getByLabelText("Available seats"), String(values.seatsAvailable));
  return userInput;
}

describe("Admin event management", () => {
  beforeEach(() => {
    getCurrentUser.mockReset().mockResolvedValue({ user: admin });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lists events and provides an admin-only navigation entry", async () => {
    const { get } = openAdminPage([event, pastEvent]);

    expect(await screen.findByRole("heading", { name: /manage events/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: event.name })).toBeInTheDocument();
    expect(screen.getByText(event.eventCode)).toBeInTheDocument();
    expect(screen.getByText(event.venue)).toBeInTheDocument();
    expect(screen.getByText("January 15, 2099 at 8:00 PM")).toBeInTheDocument();
    expect(screen.getByText("$45.50")).toBeInTheDocument();
    expect(screen.getByText("120 seats available")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: pastEvent.name })).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/events/search");

    const navigation = screen.getByRole("navigation", { name: /main navigation/i });
    expect(within(navigation).getByRole("link", { name: /manage events/i })).toHaveAttribute(
      "href",
      "/admin/events",
    );
  });

  it("keeps event actions in a right-aligned desktop row for short and long titles", async () => {
    const longTitleEvent = {
      ...pastEvent,
      _id: "event-long-title",
      eventCode: "EVT-2099-LONG",
      name: "A Very Long Event Title That Should Not Push Its Actions Onto Another Line",
    };
    openAdminPage([event, longTitleEvent]);

    for (const managedEvent of [event, longTitleEvent]) {
      const row = await screen.findByRole("article", { name: managedEvent.name });
      const actions = within(row).getByRole("group", {
        name: `Actions for ${managedEvent.name}`,
      });

      expect(actions).toHaveClass("lg:w-80", "lg:shrink-0", "lg:flex-nowrap", "justify-end");
      for (const label of [
        new RegExp(`Edit ${managedEvent.name}`),
        new RegExp(`Add seats to ${managedEvent.name}`),
        new RegExp(`Delete ${managedEvent.name}`),
      ]) {
        expect(within(actions).getByRole("button", { name: label })).toHaveClass("whitespace-nowrap");
      }
    }
  });

  it("shows a loading state while the event list is pending", async () => {
    let resolveRequest;
    const request = new Promise((resolve) => {
      resolveRequest = resolve;
    });
    window.history.pushState({}, "", "/admin/events");
    vi.spyOn(apiClient, "get").mockReturnValue(request);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/loading events/i);
    });

    await act(async () => {
      resolveRequest({ data: { events: [event] } });
      await request;
    });

    expect(await screen.findByRole("heading", { name: event.name })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("creates an event with the backend fields and adds it to the list", async () => {
    const { post } = openAdminPage([]);
    const createForm = await screen.findByRole("form", { name: /create event/i });
    const createdEvent = { ...event, _id: "event-created", date: "2099-01-15T12:00:00.000Z" };
    post.mockResolvedValueOnce({ data: { event: createdEvent } });

    const userInput = await fillEventForm(createForm);
    await userInput.click(within(createForm).getByRole("button", { name: /create event/i }));

    expect(post).toHaveBeenCalledWith("/api/events", {
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: new Date("2099-01-15T12:00").toISOString(),
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable,
    });
    expect(await screen.findByRole("heading", { name: event.name })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/event created/i);
  });

  it("edits an event and updates the displayed details", async () => {
    const userInput = userEvent.setup();
    const { put } = openAdminPage();
    const row = await screen.findByRole("article", { name: event.name });
    await userInput.click(within(row).getByRole("button", { name: /edit winter concert/i }));
    const editForm = within(row).getByRole("form", { name: /edit winter concert/i });
    const nameInput = within(editForm).getByLabelText("Event name");
    await userInput.clear(nameInput);
    await userInput.type(nameInput, "Winter Concert Encore");
    put.mockResolvedValueOnce({ data: { event: { ...event, name: "Winter Concert Encore" } } });
    await userInput.click(within(editForm).getByRole("button", { name: /save event changes/i }));

    expect(put).toHaveBeenCalledWith(
      "/api/events/event-1",
      expect.objectContaining({ name: "Winter Concert Encore" }),
    );
    expect(await screen.findByRole("heading", { name: "Winter Concert Encore" }))
      .toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/event updated/i);
  });

  it("requires confirmation before deleting an event", async () => {
    const userInput = userEvent.setup();
    const { remove } = openAdminPage();
    const row = await screen.findByRole("article", { name: event.name });

    await userInput.click(within(row).getByRole("button", { name: /delete winter concert/i }));
    const confirmation = screen.getByRole("dialog", { name: /delete winter concert/i });
    await userInput.click(within(confirmation).getByRole("button", { name: /keep event/i }));
    expect(remove).not.toHaveBeenCalled();

    await userInput.click(within(row).getByRole("button", { name: /delete winter concert/i }));
    const secondConfirmation = screen.getByRole("dialog", { name: /delete winter concert/i });
    await userInput.click(within(secondConfirmation).getByRole("button", { name: /^delete event$/i }));

    expect(remove).toHaveBeenCalledWith("/api/events/event-1");
    expect(screen.queryByRole("article", { name: event.name })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/event deleted/i);
  });

  it("adds seats and updates the event's available count", async () => {
    const userInput = userEvent.setup();
    const { post } = openAdminPage();
    const row = await screen.findByRole("article", { name: event.name });
    await userInput.click(within(row).getByRole("button", { name: /add seats to winter concert/i }));
    await userInput.type(within(row).getByLabelText(/additional seats for winter concert/i), "10");
    post.mockResolvedValueOnce({
      data: { event: { ...event, seatsAvailable: event.seatsAvailable + 10 } },
    });
    await userInput.click(within(row).getByRole("button", { name: /^add seats$/i }));

    expect(post).toHaveBeenCalledWith("/api/events/event-1/add-seats", { seats: 10 });
    expect(await screen.findByText("130 seats available")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/seats added/i);
  });

  it("shows backend validation messages when an event cannot be created", async () => {
    const userInput = userEvent.setup();
    const { post } = openAdminPage([]);
    const createForm = await screen.findByRole("form", { name: /create event/i });
    await fillEventForm(createForm);
    post.mockRejectedValueOnce({
      response: { data: { error: { message: "An event with this code already exists" } } },
    });
    await userInput.click(within(createForm).getByRole("button", { name: /create event/i }));

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("An event with this code already exists");
  });

  it("shows an error when the event list cannot be loaded", async () => {
    window.history.pushState({}, "", "/admin/events");
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("Network Error"));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't load events/i);
  });

  it("does not expose admin navigation or controls to regular users", async () => {
    getCurrentUser.mockResolvedValueOnce({ user });
    window.history.pushState({}, "", "/admin/events");
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { events: [] } });

    render(<App />);

    expect(await screen.findByRole("heading", { name: "Discover events" }))
      .toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /manage events/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /create event/i })).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/events");
    expect(window.location.pathname).toBe("/discover");
  });
});
