export function EventList({ events = [] }) {
  return (
    <ul
      aria-label="Events"
      className="divide-y divide-rule border-y border-rule"
      role="list"
    >
      {events.map((event) => (
        <li key={event._id}>
          <article className="flex min-w-0 flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:py-5">
            <h2 className="min-w-0 break-words text-lg font-semibold tracking-tight text-ink">
              {event.name}
            </h2>
            <p className="min-w-0 break-words text-sm text-muted-ink sm:text-right">
              {event.venue}
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}
