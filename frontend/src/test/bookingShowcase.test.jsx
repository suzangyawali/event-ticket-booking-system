import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/axios.js";
import LandingPage from "../pages/LandingPage.jsx";

const leftCategories = ["Live Music", "Technology", "Theatre"];
const rightCategories = ["Workshops", "Comedy", "Food & Drink"];
const allCategories = [...leftCategories, ...rightCategories];

function LocationSpy() {
  const location = useLocation();
  return <div data-testid="router-location">{`${location.pathname}${location.search}`}</div>;
}

describe("Landing booking showcase composition", () => {
  beforeEach(() => {
    vi.spyOn(apiClient, "get").mockRejectedValue({ response: { status: 401 } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the conference photo, overlapping Future Tech Summit card, floating chips, ticket stub, and elliptical orbit", async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const bookingPhoto = await screen.findByRole("img", {
      name: "Illustrative event booking screen beside a speaker presenting on stage",
    });
    const showcase = bookingPhoto.closest("figure");
    expect(showcase).toHaveClass("landing-booking-showcase");
    expect(bookingPhoto).toHaveAttribute("src", "/images/events_edited.png");
    expect(showcase).toHaveTextContent("Illustrative booking preview · Event, price, and seat details shown are samples.");

    const card = within(showcase).getByRole("region", {
      name: "Illustrative Future Tech Summit booking preview",
    });
    expect(within(card).getByText("Future Tech Summit")).toBeInTheDocument();
    expect(within(card).getByText("2 0 2 6")).toBeInTheDocument();
    expect(within(card).getByText("EVT-TECH-001")).toBeInTheDocument();
    expect(within(card).getByText("Expo Convention Center")).toBeInTheDocument();
    expect(within(card).getByText("Sat, 19 Dec 2026 · 10:00 AM")).toBeInTheDocument();
    expect(within(card).getByText("Conference")).toBeInTheDocument();
    expect(within(card).getByText("120")).toBeInTheDocument();
    expect(within(card).getByText("$25.00")).toBeInTheDocument();
    expect(within(card).getByText("$50.00")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: /book now/i })).toHaveAttribute("href", "/discover");

    expect(showcase.querySelector(".landing-preview-chip--venue")).toHaveTextContent(
      "Expo Convention Center",
    );
    const calendarChip = showcase.querySelector(".landing-preview-chip--calendar");
    expect(calendarChip).toHaveTextContent("Sat, 19 Dec 2026");
    expect(calendarChip).toHaveTextContent("10:00 AM");

    const ticketStub = showcase.querySelector(".landing-preview-ticket");
    expect(ticketStub).toBeInTheDocument();
    expect(ticketStub).toHaveAttribute("aria-hidden", "true");
    expect(ticketStub).toHaveTextContent("Event Ticket");

    const orbit = showcase.querySelector(".landing-preview-orbit");
    expect(orbit).toBeInTheDocument();
    expect(orbit).toHaveAttribute("aria-hidden", "true");
    expect(orbit.querySelector(".landing-preview-orbit-path")).toBeInTheDocument();
    expect(showcase.querySelectorAll(".landing-preview-orbit-dot").length).toBeGreaterThanOrEqual(3);
  });

  it("renders three left and three right floating category pills with varied animation timings and purple line icons", async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const bookingPhoto = await screen.findByRole("img", {
      name: "Illustrative event booking screen beside a speaker presenting on stage",
    });
    const showcase = bookingPhoto.closest("figure");

    const leftGroup = showcase.querySelector(".landing-preview-pills--left");
    const rightGroup = showcase.querySelector(".landing-preview-pills--right");
    expect(leftGroup).toBeInTheDocument();
    expect(rightGroup).toBeInTheDocument();

    for (const category of leftCategories) {
      const link = within(leftGroup).getByRole("link", { name: category });
      expect(link).toHaveAttribute("href", `/discover?category=${encodeURIComponent(category)}`);
      const icon = link.querySelector("svg");
      expect(icon).toBeInTheDocument();
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }

    for (const category of rightCategories) {
      const link = within(rightGroup).getByRole("link", { name: category });
      expect(link).toHaveAttribute("href", `/discover?category=${encodeURIComponent(category)}`);
      const icon = link.querySelector("svg");
      expect(icon).toBeInTheDocument();
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }

    const slots = [...showcase.querySelectorAll(".landing-preview-pill-slot")];
    expect(slots).toHaveLength(allCategories.length);
    const durations = slots.map((slot) => slot.style.getPropertyValue("--preview-float-duration"));
    const delays = slots.map((slot) => slot.style.getPropertyValue("--preview-float-delay"));
    expect(durations.every(Boolean)).toBe(true);
    expect(delays.every(Boolean)).toBe(true);
    expect(new Set(durations).size).toBeGreaterThanOrEqual(4);
    expect(new Set(delays).size).toBeGreaterThanOrEqual(4);
  });

  it("navigates to Discover with the selected category filter when a pill is clicked and to Discover on Book now", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/discover" element={<LocationSpy />} />
        </Routes>
      </MemoryRouter>,
    );

    const bookingPhoto = await screen.findByRole("img", {
      name: "Illustrative event booking screen beside a speaker presenting on stage",
    });
    const showcase = bookingPhoto.closest("figure");

    await user.click(within(showcase).getByRole("link", { name: "Technology" }));
    expect(screen.getByTestId("router-location")).toHaveTextContent("/discover?category=Technology");
  });

  it("navigates to Discover when clicking the illustrative Book now action", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/discover" element={<LocationSpy />} />
        </Routes>
      </MemoryRouter>,
    );

    const bookingPhoto = await screen.findByRole("img", {
      name: "Illustrative event booking screen beside a speaker presenting on stage",
    });
    const showcase = bookingPhoto.closest("figure");

    await user.click(within(showcase).getByRole("link", { name: /book now/i }));
    expect(screen.getByTestId("router-location")).toHaveTextContent("/discover");
  });

  it("updates the illustrative ticket total in the sample preview without inventing backend activity", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const bookingPhoto = await screen.findByRole("img", {
      name: "Illustrative event booking screen beside a speaker presenting on stage",
    });
    const showcase = bookingPhoto.closest("figure");
    const card = within(showcase).getByRole("region", {
      name: "Illustrative Future Tech Summit booking preview",
    });

    await user.click(within(card).getByRole("button", { name: "Increase sample ticket quantity" }));
    expect(within(card).getByText("Total (3 × $25.00)")).toBeInTheDocument();
    expect(within(card).getByText("$75.00")).toBeInTheDocument();

    await user.click(within(card).getByRole("button", { name: "Decrease sample ticket quantity" }));
    expect(within(card).getByText("Total (2 × $25.00)")).toBeInTheDocument();
    expect(within(card).getByText("$50.00")).toBeInTheDocument();
  });
});
