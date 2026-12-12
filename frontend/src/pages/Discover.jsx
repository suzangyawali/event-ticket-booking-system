import { useEffect, useState } from "react";
import { apiClient } from "../api/axios.js";
import { EventList } from "../components/events/EventList.jsx";

export default function Discover() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function fetchEvents() {
      try {
        const { data } = await apiClient.get("/api/events");
        if (isActive) setEvents(data.events);
      } catch (error) {
        if (isActive) console.error("Unable to load events", error);
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    void fetchEvents();

    return () => {
      isActive = false;
    };
  }, []);

  let eventContent;
  if (isLoading) {
    eventContent = (
      <p className="text-sm text-muted-ink" role="status">
        Loading events…
      </p>
    );
  } else if (events.length === 0) {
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
    eventContent = <EventList events={events} />;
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
