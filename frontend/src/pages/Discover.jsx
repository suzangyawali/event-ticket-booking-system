import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiClient } from "../api/axios.js";
import { EventList } from "../components/events/EventList.jsx";

const filterControlClassName =
  "min-h-12 w-full border border-rule bg-paper px-4 py-3 text-base text-ink focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple";

function getAvailableEventValues(events, property) {
  return [...new Set(
    events
      .map((event) => event[property])
      .filter((value) => typeof value === "string" && value.trim()),
  )];
}

function getUtcDateKey(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : null;
}

function isWithinDateRange(value, startDate, endDate) {
  if (!startDate && !endDate) return true;

  const eventDate = getUtcDateKey(value);
  return eventDate !== null
    && (!startDate || eventDate >= startDate)
    && (!endDate || eventDate <= endDate);
}

function isWithinPriceRange(value, minimumPrice, maximumPrice) {
  if (minimumPrice === null && maximumPrice === null) return true;
  if (!Number.isFinite(value)) return false;

  return (minimumPrice === null || value >= minimumPrice)
    && (maximumPrice === null || value <= maximumPrice);
}

export default function Discover() {
  const [searchParams] = useSearchParams();
  const categoryQueryParam = searchParams.get("category") ?? "";
  const [events, setEvents] = useState([]);
  const [requestStatus, setRequestStatus] = useState("loading");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(categoryQueryParam);
  const [selectedVenue, setSelectedVenue] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");

  useEffect(() => {
    setSelectedCategory(categoryQueryParam);
  }, [categoryQueryParam]);

  useEffect(() => {
    let isActive = true;

    async function fetchEvents() {
      try {
        const { data } = await apiClient.get("/api/events");
        if (isActive) {
          setEvents(data.events);
          setRequestStatus("success");
        }
      } catch (error) {
        if (isActive) {
          setRequestStatus("error");
          console.error("Unable to load events", error);
        }
      }
    }

    void fetchEvents();

    return () => {
      isActive = false;
    };
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const categories = getAvailableEventValues(events, "category");
  const venues = getAvailableEventValues(events, "venue");
  const hasNameQuery = normalizedQuery.length > 0;
  const hasCategoryFilter = selectedCategory.length > 0;
  const hasVenueFilter = selectedVenue.length > 0;
  const hasDateFilter = Boolean(startDate || endDate);
  const minimumPriceValue = minimumPrice === "" ? null : Number(minimumPrice);
  const maximumPriceValue = maximumPrice === "" ? null : Number(maximumPrice);
  const hasPriceFilter = minimumPriceValue !== null || maximumPriceValue !== null;
  const hasActiveFilters = hasNameQuery
    || hasCategoryFilter
    || hasVenueFilter
    || hasDateFilter
    || hasPriceFilter;
  const visibleEvents = hasActiveFilters
    ? events.filter((event) => {
      const matchesName = !hasNameQuery
        || event.name.toLowerCase().includes(normalizedQuery);
      const matchesCategory = !hasCategoryFilter
        || event.category === selectedCategory;
      const matchesVenue = !hasVenueFilter || event.venue === selectedVenue;
      const matchesDateRange = isWithinDateRange(event.date, startDate, endDate);
      const matchesPriceRange = isWithinPriceRange(
        event.ticketPrice,
        minimumPriceValue,
        maximumPriceValue,
      );

      return matchesName
        && matchesCategory
        && matchesVenue
        && matchesDateRange
        && matchesPriceRange;
    })
    : events;
  const hasNoFilterMatches = hasActiveFilters && visibleEvents.length === 0;
  const noResultsMessage = hasNameQuery && !hasDateFilter && !hasPriceFilter
    ? "No events match your search. Try another name."
    : "No events match your filters. Try adjusting your search or filters.";

  let eventContent;
  switch (requestStatus) {
    case "loading":
      eventContent = (
        <p className="text-sm text-muted-ink" role="status">
          Loading events…
        </p>
      );
      break;
    case "error":
      eventContent = (
        <p className="border-y border-rule py-8 text-base text-muted-ink sm:py-10" role="alert">
          We couldn't load events. Please try again.
        </p>
      );
      break;
    case "success":
      if (events.length === 0) {
        eventContent = (
          <p
            aria-atomic="true"
            aria-live="polite"
            className="border-y border-rule py-8 text-base text-muted-ink sm:py-10"
          >
            No upcoming events right now. Check back soon for new listings.
          </p>
        );
      } else {
        eventContent = (
          <>
            <div
              aria-label="Event filters"
              className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
              role="group"
            >
              <label className="grid gap-2 text-sm font-medium text-ink">
                Search events by name
                <input
                  className={`${filterControlClassName} placeholder:text-muted-ink`}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search event names"
                  type="search"
                  value={searchQuery}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Filter events by category
                <select
                  className={filterControlClassName}
                  onChange={(event) => setSelectedCategory(event.target.value)}
                  value={selectedCategory}
                >
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option aria-label={category} key={category} value={category}>
                      {category} events
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Filter events by venue
                <select
                  className={filterControlClassName}
                  onChange={(event) => setSelectedVenue(event.target.value)}
                  value={selectedVenue}
                >
                  <option value="">All venues</option>
                  {venues.map((venue) => (
                    <option key={venue} value={venue}>
                      {venue}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Start date
                <input
                  className={filterControlClassName}
                  onChange={(event) => setStartDate(event.target.value)}
                  type="date"
                  value={startDate}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                End date
                <input
                  className={filterControlClassName}
                  onChange={(event) => setEndDate(event.target.value)}
                  type="date"
                  value={endDate}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Minimum ticket price
                <input
                  className={filterControlClassName}
                  min="0"
                  onChange={(event) => setMinimumPrice(event.target.value)}
                  step="any"
                  type="number"
                  value={minimumPrice}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Maximum ticket price
                <input
                  className={filterControlClassName}
                  min="0"
                  onChange={(event) => setMaximumPrice(event.target.value)}
                  step="any"
                  type="number"
                  value={maximumPrice}
                />
              </label>
            </div>
            {hasNoFilterMatches ? (
              <p aria-live="polite" className="border-y border-rule py-8 text-base text-muted-ink sm:py-10" role="status">
                {noResultsMessage}
              </p>
            ) : (
              <EventList events={visibleEvents} />
            )}
          </>
        );
      }
      break;
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
      <header className="mb-8 border-b border-rule pb-6 sm:mb-10 sm:pb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Discover events
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-ink">
          Find a gathering that gives your calendar something to look forward to.
        </p>
      </header>
      <section aria-label="Upcoming events">
        {eventContent}
      </section>
    </main>
  );
}
