import { useId } from "react";
import { Link } from "react-router-dom";

const eventDateFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});

const ticketPriceFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  minimumFractionDigits: 2,
  style: "currency",
});

function getText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function getEventDate(value) {
  if (value == null || value === "") return null;

  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;

  return {
    dateTime: date.toISOString(),
    label: eventDateFormatter.format(date),
  };
}

function getTicketPrice(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return null;
  }

  return ticketPriceFormatter.format(value);
}

export function EventCard({ event: providedEvent = {} }) {
  const event = providedEvent && typeof providedEvent === "object"
    ? providedEvent
    : {};
  const titleId = useId();
  const name = getText(event.name) || "Untitled event";
  const venue = getText(event.venue) || "Venue to be announced";
  const category = getText(event.category) || "Category to be announced";
  const eventDate = getEventDate(event.date);
  const ticketPrice = getTicketPrice(event.ticketPrice);

  return (
    <article
      aria-labelledby={titleId}
      className="flex h-full flex-col border border-rule bg-paper p-5 sm:p-6"
    >
      <p className="text-sm font-medium text-fora-purple">{category}</p>
      <h2
        className="mt-2 break-words text-xl font-semibold tracking-tight text-ink sm:text-2xl"
        id={titleId}
      >
        {name}
      </h2>
      <p className="mt-2 break-words text-sm text-muted-ink">
        <span className="sr-only">Venue: </span>{venue}
      </p>
      <dl className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-rule pt-4">
        <div>
          <dt className="sr-only">Date</dt>
          <dd className="text-sm text-muted-ink">
            {eventDate ? (
              <time dateTime={eventDate.dateTime}>{eventDate.label}</time>
            ) : (
              "Date to be announced"
            )}
          </dd>
        </div>
        <div>
          <dt className="sr-only">Ticket price</dt>
          <dd className="text-base font-semibold text-ink">
            {ticketPrice ?? "Price to be announced"}
          </dd>
        </div>
      </dl>
      {event._id && (
        <Link
          className="mt-5 inline-flex min-h-11 w-fit items-center border border-rule px-4 text-sm font-medium text-ink no-underline hover:border-fora-purple hover:text-fora-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
          to={`/events/${event._id}`}
        >
          Explore event
        </Link>
      )}
    </article>
  );
}
