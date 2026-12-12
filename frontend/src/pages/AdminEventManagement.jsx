import { useEffect, useRef, useState } from "react";
import { apiClient } from "../api/axios.js";

const eventDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "UTC",
});

const priceFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  minimumFractionDigits: 2,
  style: "currency",
});

const inputClassName =
  "min-h-11 w-full border border-rule bg-paper px-3 py-2 text-base text-ink focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple";

const emptyEvent = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  date: "",
  ticketPrice: "",
  seatsAvailable: "",
};

const eventFields = [
  { label: "Event code", name: "eventCode", type: "text" },
  { label: "Event name", name: "name", type: "text" },
  { label: "Venue", name: "venue", type: "text" },
  { label: "Category", name: "category", type: "text" },
  { label: "Date and time", name: "date", type: "datetime-local" },
  { label: "Ticket price", min: "0", name: "ticketPrice", step: "any", type: "number" },
  { label: "Available seats", min: "0", name: "seatsAvailable", step: "1", type: "number" },
];

function formatDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? eventDateFormatter.format(date) : "Date unavailable";
}

function toDateTimeInput(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function getEventFormValues(event) {
  return {
    eventCode: event.eventCode || "",
    name: event.name || "",
    venue: event.venue || "",
    category: event.category || "",
    date: toDateTimeInput(event.date),
    ticketPrice: String(event.ticketPrice ?? ""),
    seatsAvailable: String(event.seatsAvailable ?? ""),
  };
}

function getEventPayload(values) {
  return {
    eventCode: values.eventCode.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category.trim(),
    date: new Date(values.date).toISOString(),
    ticketPrice: Number(values.ticketPrice),
    seatsAvailable: Number(values.seatsAvailable),
  };
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.error?.message || fallback;
}

function EventFields({ formName, values, onChange }) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <legend className="sr-only">{formName} details</legend>
      {eventFields.map(({ label, min, name, step, type }) => (
        <label className="grid gap-2 text-sm font-medium text-ink" key={name}>
          {label}
          <input
            className={inputClassName}
            min={min}
            name={name}
            onChange={(changeEvent) => onChange({ ...values, [name]: changeEvent.target.value })}
            required
            step={step}
            type={type}
            value={values[name]}
          />
        </label>
      ))}
    </fieldset>
  );
}

function EventEditor({ event, busy, onCancel, onSave }) {
  const [values, setValues] = useState(getEventFormValues(event));
  const formName = `Edit ${event.name}`;

  function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    onSave(getEventPayload(values));
  }

  return (
    <form aria-label={formName} className="mt-5 border-t border-rule pt-5" onSubmit={handleSubmit}>
      <EventFields formName={formName} onChange={setValues} values={values} />
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          className="inline-flex min-h-11 items-center bg-fora-purple px-4 text-sm font-medium text-white hover:bg-[#65358f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:opacity-60"
          disabled={busy}
          type="submit"
        >
          {busy ? "Saving…" : "Save event changes"}
        </button>
        <button
          className="inline-flex min-h-11 items-center border border-rule px-4 text-sm font-medium text-ink hover:border-fora-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
          onClick={onCancel}
          type="button"
        >
          Cancel edit
        </button>
      </div>
    </form>
  );
}

function DeleteConfirmation({ eventName, busy, onCancel, onConfirm }) {
  const titleId = `delete-title-${eventName.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;

  return (
    <div
      aria-labelledby={titleId}
      className="mt-5 border border-rule bg-[#f3ede4] p-5"
      role="dialog"
    >
      <h3 className="text-base font-semibold text-ink" id={titleId}>
        Delete {eventName}?
      </h3>
      <p className="mt-2 text-sm text-muted-ink">This event will be removed from the listing.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          className="inline-flex min-h-10 items-center border border-red-300 px-4 text-sm font-medium text-red-700 hover:border-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:opacity-60"
          disabled={busy}
          onClick={onConfirm}
          type="button"
        >
          {busy ? "Deleting…" : "Delete event"}
        </button>
        <button
          className="inline-flex min-h-10 items-center border border-rule px-4 text-sm font-medium text-ink hover:border-fora-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
          onClick={onCancel}
          type="button"
        >
          Keep event
        </button>
      </div>
    </div>
  );
}

function AddSeatsForm({ event, busy, onCancel, onSubmit }) {
  const [seats, setSeats] = useState("");

  function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    onSubmit(Number(seats));
  }

  return (
    <form
      aria-label={`Add seats to ${event.name}`}
      className="mt-5 flex flex-wrap items-end gap-3 border-t border-rule pt-5"
      onSubmit={handleSubmit}
    >
      <label className="grid w-full max-w-xs gap-2 text-sm font-medium text-ink">
        Additional seats for {event.name}
        <input
          className={inputClassName}
          min="1"
          onChange={(changeEvent) => setSeats(changeEvent.target.value)}
          required
          step="1"
          type="number"
          value={seats}
        />
      </label>
      <button
        className="inline-flex min-h-11 items-center bg-fora-purple px-4 text-sm font-medium text-white hover:bg-[#65358f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:opacity-60"
        disabled={busy}
        type="submit"
      >
        {busy ? "Adding…" : "Add seats"}
      </button>
      <button
        className="inline-flex min-h-11 items-center border border-rule px-4 text-sm font-medium text-ink hover:border-fora-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
        onClick={onCancel}
        type="button"
      >
        Cancel
      </button>
    </form>
  );
}

function EventRow({
  event,
  isBusy,
  isEditing,
  isAddingSeats,
  isConfirmingDelete,
  onAddSeats,
  onCancelEdit,
  onDismissAction,
  onDelete,
  onEdit,
  onSave,
  onShowAddSeats,
  onShowDelete,
}) {
  return (
    <article
      aria-labelledby={`event-title-${event._id}`}
      className="border-x border-b border-rule bg-white p-5 sm:p-6"
    >
      {!isEditing && (
        <>
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="min-w-0 lg:flex-1">
              <p className="text-sm font-medium text-fora-purple">{event.category}</p>
              <h3
                className="mt-2 break-words text-xl font-semibold tracking-tight text-ink sm:text-2xl"
                id={`event-title-${event._id}`}
              >
                {event.name}
              </h3>
              <p className="mt-2 break-words text-sm text-muted-ink">{event.eventCode}</p>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-ink">Venue</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">{event.venue}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-ink">Date and time</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">{formatDate(event.date)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-ink">Ticket price</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">{priceFormatter.format(event.ticketPrice)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-ink">Available seats</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">{event.seatsAvailable} seats available</dd>
                </div>
              </dl>
            </div>

            <div
              aria-label={`Actions for ${event.name}`}
              className="flex w-full flex-wrap justify-end gap-2 lg:w-80 lg:shrink-0 lg:flex-nowrap"
              role="group"
            >
              <button
                aria-label={`Edit ${event.name}`}
                className="inline-flex min-h-10 items-center whitespace-nowrap border border-rule px-3 text-sm font-medium text-ink hover:border-fora-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
                onClick={onEdit}
                type="button"
              >
                Edit
              </button>
              <button
                aria-label={`Add seats to ${event.name}`}
                className="inline-flex min-h-10 items-center whitespace-nowrap border border-rule px-3 text-sm font-medium text-ink hover:border-fora-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
                onClick={onShowAddSeats}
                type="button"
              >
                Add seats
              </button>
              <button
                aria-label={`Delete ${event.name}`}
                className="inline-flex min-h-10 items-center whitespace-nowrap border border-red-300 px-3 text-sm font-medium text-red-700 hover:border-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple"
                onClick={onShowDelete}
                type="button"
              >
                Delete
              </button>
            </div>
          </div>

          {isAddingSeats && (
            <AddSeatsForm
              busy={isBusy}
              event={event}
              onCancel={onDismissAction}
              onSubmit={onAddSeats}
            />
          )}
          {isConfirmingDelete && (
            <DeleteConfirmation
              busy={isBusy}
              eventName={event.name}
              onCancel={onDismissAction}
              onConfirm={onDelete}
            />
          )}
        </>
      )}

      {isEditing && (
        <EventEditor
          busy={isBusy}
          event={event}
          onCancel={onCancelEdit}
          onSave={onSave}
        />
      )}
    </article>
  );
}

export default function AdminEventManagement() {
  const [events, setEvents] = useState([]);
  const [requestStatus, setRequestStatus] = useState("loading");
  const [createValues, setCreateValues] = useState(emptyEvent);
  const [editingEventId, setEditingEventId] = useState(null);
  const [addingSeatsEventId, setAddingSeatsEventId] = useState(null);
  const [deletingEventId, setDeletingEventId] = useState(null);
  const [pendingAction, setPendingAction] = useState("");
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const isMounted = useRef(false);

  useEffect(() => {
    let isActive = true;
    isMounted.current = true;

    async function loadEvents() {
      try {
        const { data } = await apiClient.get("/api/events/search");
        if (isActive) {
          setEvents(data.events);
          setRequestStatus("success");
        }
      } catch {
        if (isActive) setRequestStatus("error");
      }
    }

    void loadEvents();

    return () => {
      isActive = false;
      isMounted.current = false;
    };
  }, []);

  async function createEvent(submitEvent) {
    submitEvent.preventDefault();
    setPendingAction("create");
    setFeedback({ type: "", message: "" });

    try {
      const { data } = await apiClient.post("/api/events", getEventPayload(createValues));
      if (isMounted.current) {
        setEvents((currentEvents) => [data.event, ...currentEvents]);
        setCreateValues(emptyEvent);
        setFeedback({ type: "success", message: "Event created." });
      }
    } catch (error) {
      if (isMounted.current) {
        setFeedback({
          type: "error",
          message: getErrorMessage(error, "We couldn't create this event. Check the details and try again."),
        });
      }
    } finally {
      if (isMounted.current) setPendingAction("");
    }
  }

  async function updateEvent(eventId, payload) {
    setPendingAction(`edit-${eventId}`);
    setFeedback({ type: "", message: "" });

    try {
      const { data } = await apiClient.put(`/api/events/${eventId}`, payload);
      if (isMounted.current) {
        setEvents((currentEvents) => currentEvents.map((event) => (
          event._id === eventId ? data.event : event
        )));
        setEditingEventId(null);
        setFeedback({ type: "success", message: "Event updated." });
      }
    } catch (error) {
      if (isMounted.current) {
        setFeedback({
          type: "error",
          message: getErrorMessage(error, "We couldn't update this event. Check the details and try again."),
        });
      }
    } finally {
      if (isMounted.current) setPendingAction("");
    }
  }

  async function deleteEvent(eventId) {
    setPendingAction(`delete-${eventId}`);
    setFeedback({ type: "", message: "" });

    try {
      await apiClient.delete(`/api/events/${eventId}`);
      if (isMounted.current) {
        setEvents((currentEvents) => currentEvents.filter((event) => event._id !== eventId));
        setDeletingEventId(null);
        setFeedback({ type: "success", message: "Event deleted." });
      }
    } catch (error) {
      if (isMounted.current) {
        setFeedback({
          type: "error",
          message: getErrorMessage(error, "We couldn't delete this event. Please try again."),
        });
      }
    } finally {
      if (isMounted.current) setPendingAction("");
    }
  }

  async function addSeats(eventId, seats) {
    setPendingAction(`seats-${eventId}`);
    setFeedback({ type: "", message: "" });

    try {
      const { data } = await apiClient.post(`/api/events/${eventId}/add-seats`, { seats });
      if (isMounted.current) {
        setEvents((currentEvents) => currentEvents.map((event) => (
          event._id === eventId ? data.event : event
        )));
        setAddingSeatsEventId(null);
        setFeedback({ type: "success", message: "Seats added." });
      }
    } catch (error) {
      if (isMounted.current) {
        setFeedback({
          type: "error",
          message: getErrorMessage(error, "We couldn't add seats to this event. Please try again."),
        });
      }
    } finally {
      if (isMounted.current) setPendingAction("");
    }
  }

  if (requestStatus === "loading") {
    return (
      <main aria-busy="true" className="mx-auto min-h-[60vh] max-w-7xl px-4 py-8 text-ink sm:px-6 sm:py-12 lg:px-12">
        <p className="text-base text-muted-ink" role="status">Loading events…</p>
      </main>
    );
  }

  if (requestStatus === "error") {
    return (
      <main className="mx-auto min-h-[60vh] max-w-7xl px-4 py-8 text-ink sm:px-6 sm:py-12 lg:px-12">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Manage events</h1>
        <p className="mt-8 border-y border-rule py-8 text-base text-muted-ink" role="alert">
          We couldn't load events. Please try again.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 text-ink sm:px-6 sm:py-12 lg:px-12">
      <header className="mb-8 border-b border-rule pb-6 sm:mb-10 sm:pb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Manage events</h1>
        <p className="mt-3 max-w-2xl text-base text-muted-ink">
          Keep event details and seat availability up to date.
        </p>
      </header>

      {feedback.message && (
        <p
          className={`mb-6 border-y border-rule py-4 text-sm ${feedback.type === "error" ? "text-red-700" : "text-fora-purple"}`}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.message}
        </p>
      )}

      <section aria-labelledby="create-event-title" className="mb-12 border-b border-rule pb-10">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight" id="create-event-title">
          Create an event
        </h2>
        <form aria-label="Create event" className="grid gap-5" onSubmit={createEvent}>
          <EventFields formName="Create event" onChange={setCreateValues} values={createValues} />
          <button
            className="inline-flex min-h-11 w-fit items-center bg-fora-purple px-5 text-sm font-medium text-white hover:bg-[#65358f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:opacity-60"
            disabled={pendingAction === "create"}
            type="submit"
          >
            {pendingAction === "create" ? "Creating…" : "Create event"}
          </button>
        </form>
      </section>

      <section aria-labelledby="event-list-title">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight" id="event-list-title">
          Existing events
        </h2>
        {events.length === 0 ? (
          <p className="border-y border-rule py-8 text-base text-muted-ink">
            No events are listed yet. Create an event to get started.
          </p>
        ) : (
          <div className="border-t border-rule">
            {events.map((event) => (
              <EventRow
                event={event}
                isAddingSeats={addingSeatsEventId === event._id}
                isBusy={pendingAction.endsWith(event._id)}
                isConfirmingDelete={deletingEventId === event._id}
                isEditing={editingEventId === event._id}
                key={event._id}
                onAddSeats={(seats) => addSeats(event._id, seats)}
                onCancelEdit={() => setEditingEventId(null)}
                onDismissAction={() => {
                  setAddingSeatsEventId(null);
                  setDeletingEventId(null);
                }}
                onDelete={() => deleteEvent(event._id)}
                onEdit={() => {
                  setDeletingEventId(null);
                  setAddingSeatsEventId(null);
                  setEditingEventId(event._id);
                }}
                onSave={(payload) => updateEvent(event._id, payload)}
                onShowAddSeats={() => {
                  setDeletingEventId(null);
                  setEditingEventId(null);
                  setAddingSeatsEventId(event._id);
                }}
                onShowDelete={() => {
                  setAddingSeatsEventId(null);
                  setEditingEventId(null);
                  setDeletingEventId(event._id);
                }}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
