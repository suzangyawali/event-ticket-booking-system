import { useState } from "react";
import { Link } from "react-router-dom";
import { CategoryIcon } from "./ExploreByMood.jsx";

const LEFT_PILLS = [
  { category: "Live Music", slot: "live-music", duration: "5.4s", delay: "0s" },
  { category: "Technology", slot: "technology", duration: "6.6s", delay: "-1.8s" },
  { category: "Theatre", slot: "theatre", duration: "5.9s", delay: "-3.1s" },
];

const RIGHT_PILLS = [
  { category: "Workshops", slot: "workshops", duration: "6.2s", delay: "-0.9s" },
  { category: "Comedy", slot: "comedy", duration: "7.1s", delay: "-2.4s" },
  { category: "Food & Drink", slot: "food-drink", duration: "5.7s", delay: "-1.2s" },
];

const ORBIT_TRAVEL_DOTS = [
  { delay: "0s", size: 10 },
  { delay: "-9s", size: 8 },
  { delay: "-18s", size: 10 },
  { delay: "-27s", size: 8 },
];

const SAMPLE_PRICE = 25;

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function PreviewPillColumn({ className, pills }) {
  return (
    <ul aria-label="Featured event categories" className={`landing-preview-pills ${className}`}>
      {pills.map(({ category, slot, duration, delay }) => (
        <li
          className={`landing-preview-pill-slot landing-preview-pill-slot--${slot}`}
          key={category}
          style={{
            "--preview-float-delay": delay,
            "--preview-float-duration": duration,
          }}
        >
          <Link
            className="landing-preview-pill"
            to={`/discover?category=${encodeURIComponent(category)}`}
          >
            <CategoryIcon category={category} />
            <span>{category}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function BookingShowcase() {
  const [ticketCount, setTicketCount] = useState(2);
  const formattedPrice = priceFormatter.format(SAMPLE_PRICE);
  const formattedTotal = priceFormatter.format(ticketCount * SAMPLE_PRICE);

  return (
    <figure className="landing-booking-showcase landing-reveal">
      <div className="landing-preview-stage">
        <svg
          aria-hidden="true"
          className="landing-preview-orbit"
          focusable="false"
          preserveAspectRatio="xMidYMid meet"
          viewBox="0 0 1160 640"
        >
          <ellipse
            className="landing-preview-orbit-path"
            cx="580"
            cy="320"
            fill="none"
            rx="510"
            ry="265"
          />
        </svg>

        <div aria-hidden="true" className="landing-preview-orbit-dots">
          {ORBIT_TRAVEL_DOTS.map((dot, index) => (
            <span
              className="landing-preview-orbit-x"
              key={index}
              style={{ "--orbit-phase": dot.delay }}
            >
              <span
                className="landing-preview-orbit-dot"
                style={{
                  "--dot-size": `${dot.size}px`,
                  "--orbit-y-phase": `calc(${dot.delay} - 9s)`,
                }}
              />
            </span>
          ))}
        </div>

        <div aria-hidden="true" className="landing-preview-chip landing-preview-chip--venue">
          <svg focusable="false" viewBox="0 0 24 24">
            <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          <span>Expo Convention Center</span>
        </div>

        <div aria-hidden="true" className="landing-preview-chip landing-preview-chip--calendar">
          <svg focusable="false" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="2.5" />
            <path d="M16 3v4M8 3v4M3 10h18" />
          </svg>
          <div>
            <strong>Sat, 19 Dec 2026</strong>
            <span>10:00 AM</span>
          </div>
        </div>

        <PreviewPillColumn className="landing-preview-pills--left" pills={LEFT_PILLS} />
        <PreviewPillColumn className="landing-preview-pills--right" pills={RIGHT_PILLS} />

        <div className="landing-preview-composition">
          <div className="landing-hero-photo-frame">
            <img
              alt="Illustrative event booking screen beside a speaker presenting on stage"
              className="landing-hero-photo-img"
              decoding="async"
              height={1108}
              loading="lazy"
              src="/images/events_edited.png"
              width={1434}
            />
          </div>

          <div
            aria-label="Illustrative Future Tech Summit booking preview"
            className="landing-preview-card"
            role="region"
          >
            <div className="landing-preview-card-head">
              <h3>Future Tech Summit</h3>
              <p className="landing-preview-card-year">2 0 2 6</p>
              <p className="landing-preview-card-code">EVT-TECH-001</p>
            </div>

            <div className="landing-preview-card-body">
              <p className="landing-preview-card-title">Event details</p>
              <dl className="landing-preview-details">
                <div>
                  <dt>Venue</dt>
                  <dd>Expo Convention Center</dd>
                </div>
                <div>
                  <dt>Date &amp; time</dt>
                  <dd>Sat, 19 Dec 2026 · 10:00 AM</dd>
                </div>
                <div>
                  <dt>Category</dt>
                  <dd>
                    <span className="landing-preview-badge">Conference</span>
                  </dd>
                </div>
                <div>
                  <dt>Seats available</dt>
                  <dd>120</dd>
                </div>
              </dl>

              <div className="landing-preview-divider" />

              <dl className="landing-preview-details landing-preview-details--pricing">
                <div>
                  <dt>Price per ticket</dt>
                  <dd>{formattedPrice}</dd>
                </div>
                <div className="landing-preview-stepper-row">
                  <dt>Number of tickets</dt>
                  <dd className="landing-preview-stepper">
                    <button
                      aria-label="Decrease sample ticket quantity"
                      disabled={ticketCount <= 1}
                      onClick={() => setTicketCount((count) => Math.max(1, count - 1))}
                      type="button"
                    >
                      −
                    </button>
                    <span aria-live="polite">{ticketCount}</span>
                    <button
                      aria-label="Increase sample ticket quantity"
                      disabled={ticketCount >= 8}
                      onClick={() => setTicketCount((count) => Math.min(8, count + 1))}
                      type="button"
                    >
                      +
                    </button>
                  </dd>
                </div>
              </dl>

              <div className="landing-preview-divider" />

              <div className="landing-preview-total-row">
                <span>{`Total (${ticketCount} × ${formattedPrice})`}</span>
                <strong>{formattedTotal}</strong>
              </div>

              <Link className="landing-preview-book-btn" to="/discover">
                <span>Book now</span>
                <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                  <path d="M5 12h14m-5-5 5 5-5 5" />
                </svg>
              </Link>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="landing-preview-ticket">
          <div className="landing-preview-ticket-sparks">
            <span />
            <span />
            <span />
          </div>
          <div className="landing-preview-ticket-copy">
            <strong>Event </strong>
            <strong>Ticket</strong>
          </div>
          <div className="landing-preview-ticket-barcode" />
        </div>
      </div>

      <figcaption className="landing-booking-showcase-caption">
        Illustrative booking preview · Event, price, and seat details shown are samples.
      </figcaption>
    </figure>
  );
}
