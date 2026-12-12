import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiClient } from "../api/axios.js";

const eventDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "UTC",
});

const ticketPriceFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  minimumFractionDigits: 2,
  style: "currency",
});

const fieldClassName =
  "mt-2 min-h-12 w-full border border-rule bg-paper px-4 py-3 text-base text-ink focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple";

function formatEventDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? eventDateFormatter.format(date) : null;
}

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [requestStatus, setRequestStatus] = useState("loading");
  const [quantity, setQuantity] = useState("1");
  const [bookingStatus, setBookingStatus] = useState("idle");
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    let isActive = true;
    setEvent(null);
    setRequestStatus("loading");

    async function loadEvent() {
      try {
        const { data } = await apiClient.get(`/api/events/${id}`);
        if (isActive) {
          setEvent(data.event);
          setRequestStatus("success");
        }
      } catch {
        if (isActive) setRequestStatus("error");
      }
    }

    void loadEvent();

    return () => {
      isActive = false;
      isMounted.current = false;
    };
  }, [id]);

  if (requestStatus === "loading") {
    return (
      <main className="mx-auto min-h-[60vh] max-w-7xl px-4 py-10 text-muted-ink sm:px-6 lg:px-12">
        <p role="status">Loading event details…</p>
      </main>
    );
  }

  if (requestStatus === "error" || !event) {
    return (
      <main className="mx-auto min-h-[60vh] max-w-7xl px-4 py-10 sm:px-6 lg:px-12">
        <p className="border-y border-rule py-8 text-base text-muted-ink" role="alert">
          We couldn't load this event. Please return to Discover and try again.
        </p>
        <Link className="mt-6 inline-flex text-fora-purple underline underline-offset-4" to="/discover">
          Back to Discover
        </Link>
      </main>
    );
  }

  const eventDate = formatEventDate(event.date);
  const ticketPrice = Number.isFinite(event.ticketPrice) ? event.ticketPrice : 0;
  const ticketCount = Number(quantity);
  const eventStart = new Date(event.date).getTime();
  const totalPrice = ticketPriceFormatter.format(
    ticketPrice * (Number.isFinite(ticketCount) && ticketCount > 0 ? ticketCount : 0),
  );
  const hasEventStarted = !Number.isFinite(eventStart) || eventStart <= Date.now();
  const isSoldOut = !Number.isFinite(event.seatsAvailable) || event.seatsAvailable <= 0;
  const isBookingUnavailable = isSoldOut || hasEventStarted;

  async function handleBooking(eventSubmit) {
    eventSubmit.preventDefault();
    const hasValidQuantity = Number.isInteger(ticketCount)
      && ticketCount > 0
      && ticketCount <= event.seatsAvailable;

    if (!hasValidQuantity || isBookingUnavailable) return;

    setBookingStatus("loading");
    try {
      await apiClient.post(`/api/events/${id}/book`, { tickets: ticketCount });
      if (isMounted.current) setBookingStatus("success");
    } catch {
      if (isMounted.current) setBookingStatus("error");
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 text-ink sm:px-6 sm:py-12 lg:px-12">
      <nav aria-label="Breadcrumb" className="mb-8 text-sm text-muted-ink">
        <Link className="underline decoration-rule underline-offset-4 hover:text-fora-purple" to="/discover">
          Discover
        </Link>
        <span aria-hidden="true" className="px-2">/</span>
        <span aria-current="page">{event.name}</span>
      </nav>

      <header className="border-b border-rule pb-8 sm:pb-10">
        <p className="mb-3 text-sm font-semibold text-fora-purple">{event.category}</p>
        <h1 className="max-w-4xl text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl lg:text-6xl">
          {event.name}
        </h1>
      </header>

      <div className="grid gap-10 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <section aria-label="Event information" className="min-w-0">
          <h2 className="mb-7 text-2xl font-semibold tracking-tight sm:text-3xl">
            Make a night of it.
          </h2>
          <dl className="grid gap-6 border-b border-rule pb-8 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-muted-ink">Date and time</dt>
              <dd className="mt-1 text-lg">
                {eventDate ? (
                  <time dateTime={new Date(event.date).toISOString()}>{eventDate}</time>
                ) : "To be announced"}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-ink">Venue</dt>
              <dd className="mt-1 text-lg">{event.venue}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-ink">Available seats</dt>
              <dd className="mt-1 text-lg">
                {isSoldOut ? "Sold out" : `${event.seatsAvailable} seats available`}
              </dd>
            </div>
          </dl>
        </section>

        <aside aria-labelledby="ticket-panel-title" className="h-fit border border-rule bg-white p-5 sm:p-7">
          <h2 className="text-2xl font-semibold tracking-tight" id="ticket-panel-title">
            Your tickets
          </h2>
          <p className="mt-3 text-muted-ink">
            <span className="text-3xl font-semibold text-ink">{ticketPriceFormatter.format(ticketPrice)}</span>
            <span className="ml-2">per ticket</span>
          </p>
          <p className="mt-2 text-sm text-muted-ink" aria-live="polite">
            {isSoldOut ? "No seats remaining" : `${event.seatsAvailable} seats available`}
          </p>

          <form className="mt-7 border-t border-rule pt-6" onSubmit={handleBooking}>
            <label className="block text-sm font-medium" htmlFor="ticket-quantity">
              Ticket quantity
            </label>
            <input
              className={fieldClassName}
              id="ticket-quantity"
              max={isSoldOut ? undefined : event.seatsAvailable}
              min="1"
              onChange={(changeEvent) => setQuantity(changeEvent.target.value)}
              step="1"
              type="number"
              value={quantity}
            />

            <p className="mt-6 flex items-baseline justify-between border-t border-rule pt-5 text-base">
              <span>Total</span>
              <span className="text-xl font-semibold" aria-live="polite">{totalPrice}</span>
            </p>

            {bookingStatus === "success" && (
              <p className="mt-4 text-sm text-fora-purple" role="status">
                Booking confirmed.
              </p>
            )}
            {bookingStatus === "error" && (
              <p className="mt-4 text-sm text-red-700" role="alert">
                We couldn't complete your booking. Please check availability and try again.
              </p>
            )}

            {hasEventStarted && !isSoldOut && (
              <p className="mt-4 text-sm text-muted-ink" role="status">
                This event has already started and can no longer be booked.
              </p>
            )}
            <button
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center bg-fora-purple px-5 py-3 text-base font-medium text-white hover:bg-[#65358f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:cursor-not-allowed disabled:bg-muted-ink motion-reduce:transition-none"
              disabled={isBookingUnavailable || bookingStatus === "loading"}
              type="submit"
            >
              {bookingStatus === "loading" ? "Booking…" : isSoldOut ? "Sold out" : "Book tickets"}
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}
