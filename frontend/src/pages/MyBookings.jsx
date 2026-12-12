import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../api/axios.js";

const eventDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "UTC",
});

const bookingDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

const priceFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  minimumFractionDigits: 2,
  style: "currency",
});

function getFormattedDate(value, formatter) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;

  return {
    dateTime: date.toISOString(),
    label: formatter.format(date),
  };
}

function canCancelBooking(booking) {
  const eventStart = new Date(booking.event?.date).getTime();
  return booking.status === "confirmed"
    && Number.isFinite(eventStart)
    && eventStart > Date.now();
}

function formatStatus(status = "unknown") {
  if (typeof status !== "string" || status.length === 0) return "Unknown";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function PageFrame({ busy = false, children }) {
  return (
    <main
      aria-busy={busy}
      className="mx-auto min-h-[60vh] max-w-7xl px-4 py-8 text-ink sm:px-6 sm:py-12 lg:px-12"
    >
      {children}
    </main>
  );
}

function PageHeading() {
  return (
    <header className="mb-8 border-b border-rule pb-6 sm:mb-10 sm:pb-8">
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Your bookings
      </h1>
      <p className="mt-3 text-base text-muted-ink">Every ticket, in one place.</p>
    </header>
  );
}

function BookingRow({ booking, isCancelling, onCancel }) {
  const event = booking.event || {};
  const eventDate = getFormattedDate(event.date, eventDateFormatter);
  const bookingDate = getFormattedDate(booking.bookedAt, bookingDateFormatter);
  const eventName = typeof event.name === "string" && event.name.trim() ? event.name : null;
  const venue = typeof event.venue === "string" && event.venue.trim() ? event.venue : null;
  const canCancel = canCancelBooking(booking);
  const titleId = `booking-title-${booking._id}`;

  return (
    <article
      aria-label={eventName ? undefined : `Booking ${booking._id}`}
      aria-labelledby={eventName ? titleId : undefined}
      className={`grid border-x border-b border-rule bg-white ${
        eventDate
          ? "sm:grid-cols-[10rem_minmax(0,1fr)_15rem]"
          : "sm:grid-cols-[minmax(0,1fr)_15rem]"
      }`}
    >
      {eventDate && (
        <div className="flex flex-col justify-center border-b border-rule bg-[#f3ede4] p-5 sm:border-b-0 sm:border-r sm:border-dashed">
          <p className="text-sm font-medium text-muted-ink">Event date</p>
          <p className="mt-2 text-lg font-semibold text-ink">
            <time dateTime={eventDate.dateTime}>{eventDate.label}</time>
          </p>
        </div>
      )}

      <div className="min-w-0 p-5 sm:p-6">
        {eventName && (
          <h2
            className="break-words text-xl font-semibold tracking-tight text-ink sm:text-2xl"
            id={titleId}
          >
            {eventName}
          </h2>
        )}
        {venue && <p className="mt-2 break-words text-base text-muted-ink">{venue}</p>}
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-ink">Booked on</dt>
            <dd className="mt-1 font-medium text-ink">
              {bookingDate ? (
                <time dateTime={bookingDate.dateTime}>{bookingDate.label}</time>
              ) : "Date unavailable"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-ink">Tickets</dt>
            <dd className="mt-1 font-medium text-ink">
              {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex flex-col items-start gap-4 border-t border-rule p-5 sm:justify-center sm:border-l sm:border-t-0 sm:border-dashed sm:p-6">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-2xl font-semibold text-ink">
            {priceFormatter.format(Number.isFinite(booking.totalPrice) ? booking.totalPrice : 0)}
          </span>
          <span className="text-sm text-muted-ink">total</span>
        </p>
        <span
          aria-live="polite"
          className="inline-flex min-h-8 items-center border border-rule px-3 text-sm text-ink"
        >
          {formatStatus(booking.status)}
        </span>
        {canCancel && (
          <button
            aria-label={`Cancel booking for ${eventName}`}
            className="inline-flex min-h-11 items-center border border-red-300 px-4 text-sm font-medium text-red-700 hover:border-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:cursor-wait disabled:opacity-60"
            disabled={isCancelling}
            onClick={() => onCancel(booking._id)}
            type="button"
          >
            {isCancelling ? "Cancelling…" : "Cancel booking"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [requestStatus, setRequestStatus] = useState("loading");
  const [cancellingBookingId, setCancellingBookingId] = useState(null);
  const [cancellationError, setCancellationError] = useState("");
  const isMounted = useRef(false);

  useEffect(() => {
    let isActive = true;
    isMounted.current = true;

    async function loadBookings() {
      try {
        const { data } = await apiClient.get("/api/bookings/me");
        if (isActive) {
          setBookings(data.bookings);
          setRequestStatus("success");
        }
      } catch {
        if (isActive) setRequestStatus("error");
      }
    }

    void loadBookings();

    return () => {
      isActive = false;
      isMounted.current = false;
    };
  }, []);

  async function cancelBooking(bookingId) {
    setCancellationError("");
    setCancellingBookingId(bookingId);

    try {
      const { data } = await apiClient.post(`/api/bookings/${bookingId}/cancel`);
      if (isMounted.current) {
        setBookings((currentBookings) => currentBookings.map((booking) => (
          booking._id === bookingId
            ? { ...booking, status: data.booking?.status || "cancelled" }
            : booking
        )));
      }
    } catch {
      if (isMounted.current) {
        setCancellationError("We couldn't cancel this booking. Please try again.");
      }
    } finally {
      if (isMounted.current) setCancellingBookingId(null);
    }
  }

  if (requestStatus === "loading") {
    return (
      <PageFrame busy>
        <p className="text-base text-muted-ink" role="status">Loading your bookings…</p>
      </PageFrame>
    );
  }

  if (requestStatus === "error") {
    return (
      <PageFrame>
        <PageHeading />
        <p className="border-y border-rule py-8 text-base text-muted-ink" role="alert">
          We couldn't load your bookings. Please try again.
        </p>
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      <PageHeading />
      {cancellationError && (
        <p className="mb-6 border-y border-rule py-4 text-sm text-red-700" role="alert">
          {cancellationError}
        </p>
      )}

      {bookings.length === 0 ? (
        <section aria-labelledby="empty-bookings-title" className="border-y border-rule py-10 sm:py-14">
          <h2 className="text-2xl font-semibold tracking-tight" id="empty-bookings-title">
            You haven't booked any events yet.
          </h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-ink">
            Find a gathering to look forward to, and your tickets will appear here.
          </p>
          <Link
            className="mt-6 inline-flex min-h-11 items-center bg-fora-purple px-5 text-sm font-medium text-white no-underline hover:bg-[#65358f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
            to="/discover"
          >
            Discover events
          </Link>
        </section>
      ) : (
        <section aria-label="Your bookings" className="border-t border-rule">
          {bookings.map((booking) => (
            <BookingRow
              booking={booking}
              isCancelling={cancellingBookingId === booking._id}
              key={booking._id}
              onCancel={cancelBooking}
            />
          ))}
        </section>
      )}
    </PageFrame>
  );
}
