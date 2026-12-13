import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../api/axios.js";
import { ExploreByMood, MOOD_CATEGORIES } from "../components/landing/ExploreByMood.jsx";
import LandingPage from "../pages/LandingPage.jsx";

const expectedMoodCategories = [
  "Food & Drink",
  "Live Music",
  "Talks",
  "Theatre",
  "Workshops",
  "Comedy",
  "Film Nights",
  "Sports",
];

function LocationSpy() {
  const location = useLocation();
  return <div data-testid="router-location">{`${location.pathname}${location.search}`}</div>;
}

describe("Explore by Mood section", () => {
  beforeEach(() => {
    vi.spyOn(apiClient, "get").mockRejectedValue({ response: { status: 401 } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the editorial header, all 8 mood category pills with purple line icons, the collage, and decorative orbital path", async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const heading = await screen.findByRole("heading", { name: "Explore by mood" });
    const moodSection = heading.closest("section");
    expect(moodSection).toHaveAttribute("id", "moods");
    expect(moodSection).toHaveAttribute("aria-labelledby", heading.id);

    expect(within(moodSection).getByText(/find your kind of moment/i)).toBeInTheDocument();
    expect(within(moodSection).getByText(/pick a mood/i)).toBeInTheDocument();

    const collage = within(moodSection).getByRole("img", {
      name: "A collage of people enjoying outdoor music, wellness, dining, and other shared experiences",
    });
    expect(collage).toHaveAttribute("src", "/images/home-banner-new.webp");
    expect(collage.closest(".landing-mood-stage")).toBeInTheDocument();

    const orbit = moodSection.querySelector(".landing-mood-orbit");
    expect(orbit).toBeInTheDocument();
    expect(orbit).toHaveAttribute("aria-hidden", "true");
    expect(orbit.querySelectorAll(".landing-mood-orbit-dot").length).toBeGreaterThanOrEqual(4);

    for (const category of expectedMoodCategories) {
      const link = within(moodSection).getByRole("link", { name: `Explore ${category} events` });
      expect(link).toHaveAttribute("href", `/discover?category=${encodeURIComponent(category)}`);
      expect(link).toHaveTextContent(category);
      const icon = link.querySelector("svg");
      expect(icon).toBeInTheDocument();
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("assigns distinct floating animation durations, delays, and varied pill sizes across category pills", async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const heading = await screen.findByRole("heading", { name: "Explore by mood" });
    const moodSection = heading.closest("section");
    const slots = [...moodSection.querySelectorAll(".landing-mood-slot")];
    expect(slots).toHaveLength(expectedMoodCategories.length);

    const durations = slots.map((slot) => slot.style.getPropertyValue("--mood-float-duration"));
    const delays = slots.map((slot) => slot.style.getPropertyValue("--mood-float-delay"));
    const sizeClasses = [...moodSection.querySelectorAll(".landing-mood-pill")].map((pill) =>
      ["sm", "md", "lg"].find((size) => pill.classList.contains(`landing-mood-pill--${size}`)),
    );

    expect(durations.every(Boolean)).toBe(true);
    expect(delays.every(Boolean)).toBe(true);
    expect(new Set(durations).size).toBeGreaterThanOrEqual(4);
    expect(new Set(delays).size).toBeGreaterThanOrEqual(4);
    expect(new Set(sizeClasses.filter(Boolean)).size).toBe(3);
  });

  it("marks a clicked category pill as selected and navigates to Discover with the category selected", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/discover" element={<LocationSpy />} />
        </Routes>
      </MemoryRouter>,
    );

    const theatreLink = await screen.findByRole("link", { name: "Explore Theatre events" });
    expect(theatreLink).not.toHaveAttribute("aria-current");
    expect(theatreLink).toHaveAttribute("data-selected", "false");

    await user.click(theatreLink);

    expect(screen.getByTestId("router-location")).toHaveTextContent("/discover?category=Theatre");
  });

  it("updates selection state on the mood pill when staying on the section route", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <LandingPage />
        <LocationSpy />
      </MemoryRouter>,
    );

    const filmLink = await screen.findByRole("link", { name: "Explore Film Nights events" });
    const sportsLink = screen.getByRole("link", { name: "Explore Sports events" });

    await user.click(filmLink);

    expect(filmLink).toHaveAttribute("aria-current", "true");
    expect(filmLink).toHaveAttribute("data-selected", "true");
    expect(filmLink).toHaveClass("landing-mood-pill--selected");
    expect(sportsLink).not.toHaveAttribute("aria-current");
    expect(screen.getByTestId("router-location")).toHaveTextContent("/discover?category=Film%20Nights");
  });

  it("preserves live backend categories when events are returned", async () => {
    apiClient.get.mockResolvedValue({
      data: {
        events: [
          {
            _id: "ev-1",
            name: "String Quartet",
            category: "Live Music",
            venue: "Town Hall",
            date: "2032-09-01T19:00:00.000Z",
            ticketPrice: 40,
            seatsAvailable: 20,
          },
          {
            _id: "ev-2",
            name: "Late Night Improv",
            category: "Comedy",
            venue: "Basement Club",
            date: "2032-09-02T21:00:00.000Z",
            ticketPrice: 22,
            seatsAvailable: 35,
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    const liveMusicLink = await screen.findByRole("link", { name: "Explore Live Music events" });
    expect(liveMusicLink).toHaveAttribute("href", "/discover?category=Live%20Music");
    expect(screen.getByRole("link", { name: "Explore Comedy events" })).toHaveAttribute(
      "href",
      "/discover?category=Comedy",
    );
    expect(screen.queryByRole("link", { name: "Explore Sports events" })).not.toBeInTheDocument();
  });

  it("supports controlled selection, handles overflow categories without slot collision, and preserves empty state with collage", async () => {
    const user = userEvent.setup();
    const onSelectCategory = vi.fn();
    const extraCategories = [...MOOD_CATEGORIES, "Wellness", "Literature"];

    const { rerender } = render(
      <MemoryRouter>
        <ExploreByMood
          categories={extraCategories}
          eventState="success"
          onSelectCategory={onSelectCategory}
          selectedCategory="Talks"
        />
      </MemoryRouter>,
    );

    const talksLink = screen.getByRole("link", { name: "Explore Talks events" });
    expect(talksLink).toHaveAttribute("aria-current", "true");
    expect(talksLink).toHaveClass("landing-mood-pill--selected");

    const overflowList = screen.getByRole("list", { name: "More event categories" });
    expect(within(overflowList).getByRole("link", { name: "Explore Wellness events" })).toHaveAttribute(
      "href",
      "/discover?category=Wellness",
    );
    expect(within(overflowList).getByRole("link", { name: "Explore Literature events" })).toHaveAttribute(
      "href",
      "/discover?category=Literature",
    );

    await user.click(screen.getByRole("link", { name: "Explore Comedy events" }));
    expect(onSelectCategory).toHaveBeenCalledWith("Comedy", expect.any(Object));

    rerender(
      <MemoryRouter>
        <ExploreByMood categories={[]} eventState="empty" />
      </MemoryRouter>,
    );

    expect(screen.getByText("Categories will appear with new listings.")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "A collage of people enjoying outdoor music, wellness, dining, and other shared experiences",
      }),
    ).toBeInTheDocument();
  });
});
