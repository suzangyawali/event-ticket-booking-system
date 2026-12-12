import { useEffect, useState } from "react";
import { apiClient } from "../api/axios.js";
import { EventList } from "../components/events/EventList.jsx";

export default function Discover() {
  const [events, setEvents] = useState([]);
  const [requestStatus, setRequestStatus] = useState("loading");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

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
  const categories = [...new Set(
    events
      .map((event) => event.category)
      .filter((category) => typeof category === "string" && category.trim()),
  )];
  const hasNameQuery = normalizedQuery.length > 0;
  const hasCategoryFilter = selectedCategory.length > 0;
  const hasActiveFilters = hasNameQuery || hasCategoryFilter;
  const visibleEvents = hasActiveFilters
    ? events.filter((event) => {
      const matchesName = !hasNameQuery
        || event.name.toLowerCase().includes(normalizedQuery);
      const matchesCategory = !hasCategoryFilter
        || event.category === selectedCategory;

      return matchesName && matchesCategory;
    })
    : events;
  const hasNoSearchMatches = hasNameQuery && visibleEvents.length === 0;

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
              className="mb-6 grid gap-4 sm:grid-cols-2"
              role="group"
            >
              <label className="grid gap-2 text-sm font-medium text-ink">
                Search events by name
                <input
                  className="min-h-12 w-full border border-rule bg-paper px-4 py-3 text-base text-ink placeholder:text-muted-ink focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple"
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search event names"
                  type="search"
                  value={searchQuery}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Filter events by category
                <select
                  className="min-h-12 w-full border border-rule bg-paper px-4 py-3 text-base text-ink focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple"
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
            </div>
            {hasNoSearchMatches ? (
              <p aria-live="polite" className="border-y border-rule py-8 text-base text-muted-ink sm:py-10" role="status">
                No events match your search. Try another name.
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
