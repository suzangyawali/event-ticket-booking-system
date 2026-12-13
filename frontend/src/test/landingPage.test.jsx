import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";
import { apiClient } from "../api/axios.js";
import { getCurrentUser, logout } from "../api/authApi.js";

vi.mock("../api/authApi.js", () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

const events = [
  {
    _id: "event-1",
    name: "Lanterns at Dusk",
    venue: "Riverside Hall",
    category: "Music",
    date: "2032-08-20T18:30:00.000Z",
    ticketPrice: 32,
    seatsAvailable: 42,
  },
  {
    _id: "event-2",
    name: "Ideas in Motion",
    venue: "The Foundry",
    category: "Technology",
    date: "2032-08-26T18:30:00.000Z",
    ticketPrice: 25,
    seatsAvailable: 18,
  },
];

let getEvents;

describe("public landing page", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    window.history.pushState({}, "", "/");
    getCurrentUser.mockReset().mockRejectedValue({ response: { status: 401 } });
    getEvents = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { events } });
  });

  it("introduces Fora, links to its sections and auth pages, and excludes admin navigation", async () => {
    render(<App />);

    expect(await screen.findByRole("heading", {
      level: 1,
      name: "Make room for what moves you.",
    })).toBeInTheDocument();

    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(navigation).getByRole("link", { name: "Discover" }))
      .toHaveAttribute("href", "#top");
    expect(within(navigation).getByRole("link", { name: "Categories" }))
      .toHaveAttribute("href", "#moods");
    expect(within(navigation).getByRole("link", { name: "My bookings" }))
      .toHaveAttribute("href", "/bookings");
    const header = screen.getByRole("banner");
    expect(within(header).getByRole("link", { name: "Log in" }))
      .toHaveAttribute("href", "/login");
    expect(within(header).getByRole("link", { name: "Create account" }))
      .toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "Browse all events" }))
      .toHaveAttribute("href", "/discover");
    expect(screen.queryByRole("link", { name: /admin dashboard|manage events/i }))
      .not.toBeInTheDocument();

    expect(await screen.findAllByRole("heading", { name: "Lanterns at Dusk" }))
      .toHaveLength(2);
    expect(screen.getAllByRole("heading", { name: "Ideas in Motion" }))
      .toHaveLength(2);
    expect(screen.getByRole("link", { name: "Explore Music events" }))
      .toHaveAttribute("href", "/discover?category=Music");
    expect(getEvents).toHaveBeenCalledWith("/api/events");
  });

  it("places the supplied event visuals in the featured interlude and mood collage", async () => {
    render(<App />);

    const bookingImage = await screen.findByRole("img", {
      name: "Illustrative event booking screen beside a speaker presenting on stage",
    });
    const experiencesImage = screen.getByRole("img", {
      name: "A collage of people enjoying outdoor music, wellness, dining, and other shared experiences",
    });

    expect(document.querySelector("#featured + figure")).toBe(bookingImage.closest("figure"));
    expect(document.querySelector("#moods figure")).toBe(experiencesImage.closest("figure"));
    expect(bookingImage.closest("figure")).toHaveTextContent("Event, price, and seat details shown are samples.");
    expect(bookingImage).toHaveAttribute("src", "/images/events_edited.png");
    expect(experiencesImage).toHaveAttribute("src", "/images/home-banner-new.webp");
  });

  it("shows an informative unavailable state when event data cannot be loaded", async () => {
    getEvents.mockRejectedValue(new Error("request failed"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(<App />);

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Event listings are unavailable right now. You can still explore events after signing in.");
    expect(screen.getAllByRole("link", { name: "Explore events" })
      .every((link) => link.getAttribute("href") === "/discover"))
      .toBe(true);
  });

  it("explains that sign-in is needed when the protected event endpoint rejects a visitor", async () => {
    getEvents.mockRejectedValue({ response: { status: 401 } });

    render(<App />);

    const signInLink = await screen.findByRole("link", { name: "Sign in" });
    expect(signInLink).toHaveAttribute("href", "/login");
    expect(signInLink.parentElement)
      .toHaveTextContent("Illustrative examples · not live or bookable events. Sign in to see current event listings.");
    expect(screen.getAllByRole("link", { name: "Log in" })
      .every((link) => link.getAttribute("href") === "/login"))
      .toBe(true);
  });

  it("shows a useful empty state when no upcoming events are returned", async () => {
    getEvents.mockResolvedValue({ data: { events: [] } });

    render(<App />);

    expect(await screen.findByText("No upcoming events right now. Check back soon for new listings."))
      .toBeInTheDocument();
  });

  it("returns signed-out users to the public landing page", async () => {
    const user = userEvent.setup();
    getCurrentUser.mockResolvedValue({
      user: { _id: "user-1", email: "guest@example.com", name: "Guest User", role: "USER" },
    });
    logout.mockResolvedValue({});
    window.history.pushState({}, "", "/discover");

    render(<App />);

    await user.click(await screen.findByRole("button", { name: "Open account menu for Guest User" }));
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("heading", {
      level: 1,
      name: "Make room for what moves you.",
    })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  it.each(["/discover", "/admin/events"])(
    "does not expose protected route %s to signed-out visitors",
    async (path) => {
      window.history.pushState({}, "", path);
      render(<App />);

      expect(await screen.findByRole("heading", { name: "Good to see you." }))
        .toBeInTheDocument();
      expect(window.location.pathname).toBe("/login");
    },
  );

  it("shows the animated Discover screen and links live event names to detail routes", async () => {
    render(<App />);

    expect(await screen.findByRole("region", { name: "Illustrative Fora Discover screen" }))
      .toBeInTheDocument();
    await screen.findAllByText("Lanterns at Dusk");
    expect(screen.getAllByRole("link", { name: "Lanterns at Dusk" })[0])
      .toHaveAttribute("href", "/events/event-1");
    expect(screen.getAllByRole("link", { name: "Ideas in Motion" })[0])
      .toHaveAttribute("href", "/events/event-2");
  });

  it("reveals featured cards added after the event request resolves", async () => {
    render(<App />);

    await screen.findAllByRole("heading", { name: "Lanterns at Dusk" });

    expect(document.querySelector("#featured .landing-feature-grid .landing-reveal"))
      .toHaveClass("is-visible");
  });

  it("enables smooth anchor scrolling and offsets targets below the fixed header", async () => {
    const { unmount } = render(<App />);

    await screen.findByRole("heading", { name: "Make room for what moves you." });
    expect(document.documentElement.style.scrollBehavior).toBe("smooth");
    expect(document.documentElement.style.scrollPaddingTop).toBe("80px");

    unmount();
    expect(document.documentElement.style.scrollBehavior).toBe("");
    expect(document.documentElement.style.scrollPaddingTop).toBe("");
  });

  it("moves actual categories through a left-moving marquee and links mood filters to Discover", async () => {
    render(<App />);

    const marquee = await screen.findByRole("region", { name: "Event categories" });
    await screen.findByRole("link", { name: "Explore Music events" });
    expect(marquee.querySelector(".landing-marquee__track--left"))
      .toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Explore by mood" }))
      .toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore Music events" }))
      .toHaveAttribute("href", "/discover?category=Music");
  });

  it("reproduces the stacking process cards and word-reveal editorial statement", async () => {
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Browse freely" }))
      .toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Book in a few taps" }))
      .toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Show up" })).toBeInTheDocument();
    expect(screen.getByRole("heading", {
      name: /Your next good story starts with showing up\./,
    })).toBeInTheDocument();
  });

  it("opens the reference FAQ’s first answer and supports native disclosure interaction", async () => {
    const user = userEvent.setup();
    render(<App />);

    const faq = await screen.findByRole("region", { name: "Frequently asked questions" });
    const firstQuestion = within(faq).getByText("Can I browse events without an account?");
    expect(firstQuestion.closest("details")).toHaveAttribute("open");

    const secondQuestion = within(faq).getByText("Where can I find my tickets after booking?");
    await user.click(secondQuestion);
    expect(secondQuestion.closest("details")).toHaveAttribute("open");
  });

  it("renders the illustrative Holding your seats floating preview card with circular spinner and no booking API calls", async () => {
    const postSpy = vi.spyOn(apiClient, "post");
    getEvents.mockRejectedValue({ response: { status: 401 } });

    render(<App />);

    const seatHoldCard = await screen.findByRole("region", {
      name: "Illustrative seat hold preview",
    });

    expect(seatHoldCard).toHaveClass("landing-float-card--seats");
    expect(seatHoldCard).not.toHaveAttribute("aria-live");
    expect(seatHoldCard).toHaveAttribute("data-rotation", "4");

    expect(within(seatHoldCard).getByText("Holding your seats")).toBeInTheDocument();
    expect(within(seatHoldCard).getByText("This takes a few seconds")).toBeInTheDocument();
    expect(within(seatHoldCard).getByText("Illustrative preview")).toBeInTheDocument();

    expect(seatHoldCard.querySelector(".landing-ticket-bar")).not.toBeInTheDocument();
    expect(screen.queryByText("Sample availability")).not.toBeInTheDocument();

    const spinner = seatHoldCard.querySelector(".landing-seat-spinner");
    expect(spinner).toBeInTheDocument();
    expect(spinner).toHaveAttribute("aria-hidden", "true");

    expect(postSpy).not.toHaveBeenCalled();
  });
});
