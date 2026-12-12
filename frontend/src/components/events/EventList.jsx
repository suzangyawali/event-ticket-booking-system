import { EventCard } from "./EventCard.jsx";

export function EventList({ events = [] }) {
  return (
    <ul
      aria-label="Events"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      role="list"
    >
      {events.map((event) => (
        <li className="min-w-0" key={event._id}>
          <EventCard event={event} />
        </li>
      ))}
    </ul>
  );
}
