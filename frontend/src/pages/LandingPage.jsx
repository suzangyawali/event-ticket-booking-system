import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../api/axios.js";
import "./LandingPage.css";

const sampleEvents = [
  {
    sampleKey: "after-hours",
    name: "After Hours: Live",
    category: "Music",
    venue: "The Fillmore",
    city: "San Francisco",
    date: "2027-08-20T19:30:00.000Z",
    ticketPrice: 48,
    seatsAvailable: 42,
    art: "crowd",
  },
  {
    sampleKey: "systems-wild",
    name: "Systems in the Wild",
    category: "Technology",
    venue: "Oakland",
    city: "Oakland",
    date: "2027-08-26T18:30:00.000Z",
    ticketPrice: 32,
    seatsAvailable: 18,
    art: "hall",
  },
  {
    sampleKey: "field-notes",
    name: "Field Notes: An Open-Air Table",
    category: "Arts",
    venue: "Berkeley",
    city: "Berkeley",
    date: "2027-08-29T17:00:00.000Z",
    ticketPrice: 24,
    seatsAvailable: 24,
    art: "park",
  },
  {
    sampleKey: "night-run",
    name: "Night Run: Bay to Bridge",
    category: "Sports",
    venue: "San Francisco",
    city: "San Francisco",
    date: "2027-09-04T17:00:00.000Z",
    ticketPrice: 18,
    seatsAvailable: 75,
    art: "park",
  },
];

const sampleCategories = [
  "Food and Drink",
  "Live Music",
  "Talks",
  "Theatre",
  "Workshops",
  "Comedy",
  "Film nights",
  "Sports",
];

const eventDateFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

const eventPriceFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 2,
  style: "currency",
});

function formatDate(value) {
  if (!value) return "Date to be announced";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? eventDateFormatter.format(date) : "Date to be announced";
}

function formatPrice(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? eventPriceFormatter.format(value)
    : "Price to be announced";
}

function getEventKey(event) {
  return event._id || event.sampleKey;
}

function getEventHref(event) {
  return event._id ? `/events/${event._id}` : null;
}

function EventTitle({ event, className = "" }) {
  const href = getEventHref(event);
  return href ? (
    <Link className={className} to={href}>{event.name}</Link>
  ) : (
    <span className={className}>{event.name}</span>
  );
}

function EventArtwork({ name }) {
  return (
    <svg aria-hidden="true" className="landing-art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
      <use href={`#landing-${name}`} />
    </svg>
  );
}

function LandingVisual({ alt, caption, className, height, src, width }) {
  return (
    <figure className={`landing-image-interlude ${className}`}>
      <img alt={alt} decoding="async" height={height} loading="lazy" src={src} width={width} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function ArtworkDefinitions() {
  return (
    <svg aria-hidden="true" className="landing-art-definitions" focusable="false">
      <defs>
        <radialGradient id="landing-light" cx="50%" cy="30%" r="70%">
          <stop offset="0" stopColor="#FFC15A" />
          <stop offset=".35" stopColor="#C8631C" />
          <stop offset="1" stopColor="#1A0E0A" />
        </radialGradient>
        <symbol id="landing-crowd" viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice">
          <rect width="400" height="250" fill="url(#landing-light)" />
          <g fill="#FFE2A8" opacity=".9">
            <circle cx="40" cy="40" r="4" /><circle cx="90" cy="30" r="4" />
            <circle cx="140" cy="42" r="4" /><circle cx="200" cy="28" r="5" />
            <circle cx="260" cy="42" r="4" /><circle cx="310" cy="30" r="4" />
            <circle cx="360" cy="40" r="4" />
          </g>
          <g fill="#120A0A">
            <circle cx="30" cy="200" r="20" /><circle cx="90" cy="190" r="22" />
            <circle cx="160" cy="205" r="20" /><circle cx="225" cy="188" r="23" />
            <circle cx="295" cy="203" r="21" /><circle cx="360" cy="192" r="22" />
            <path d="M0 250Q30 215 65 250ZM60 250Q95 208 135 250ZM130 250Q165 215 205 250ZM200 250Q235 205 275 250ZM270 250Q300 212 340 250ZM335 250Q370 208 400 250Z" />
            <path d="m95 150 5-32m0 32 7-30" stroke="#120A0A" strokeWidth="5" strokeLinecap="round" />
          </g>
        </symbol>
        <symbol id="landing-hall" viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice">
          <rect width="400" height="250" fill="#14233A" />
          <ellipse cx="200" cy="190" rx="150" ry="30" fill="#1D4E8F" />
          <rect x="170" y="140" width="60" height="50" fill="#0C1626" />
          <g fill="#8FA9D6" opacity=".6">
            <circle cx="60" cy="40" r="3" /><circle cx="140" cy="30" r="3" />
            <circle cx="260" cy="34" r="3" /><circle cx="340" cy="44" r="3" />
          </g>
          <g fill="#0A101B">
            <circle cx="40" cy="225" r="16" /><circle cx="110" cy="232" r="15" />
            <circle cx="290" cy="228" r="16" /><circle cx="360" cy="224" r="15" />
          </g>
        </symbol>
        <symbol id="landing-park" viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice">
          <rect width="400" height="250" fill="#CFE0EF" />
          <rect y="120" width="400" height="130" fill="#7FA05A" />
          <rect x="90" y="80" width="220" height="60" fill="#E8DFCF" />
          <rect x="90" y="76" width="220" height="8" fill="#B99A6B" />
          <g fill="#7A4B2A">
            <rect x="110" y="170" width="100" height="14" rx="3" />
            <rect x="230" y="190" width="100" height="14" rx="3" />
          </g>
          <g fill="#2F3B4A">
            <circle cx="130" cy="156" r="9" /><circle cx="170" cy="158" r="9" />
            <circle cx="250" cy="176" r="9" /><circle cx="300" cy="178" r="9" />
          </g>
        </symbol>
      </defs>
    </svg>
  );
}

function HeroEventPreview({ event, isIllustrative }) {
  return (
    <div className="landing-pick">
      <EventArtwork name={event.art || "crowd"} />
      <span className="landing-pick-tag">
        {isIllustrative ? "Sample inventory" : `${event.seatsAvailable ?? 0} tickets left`}
      </span>
      <div className="landing-pick-copy">
        <small>{isIllustrative ? "Illustrative pick" : "Featured event"}</small>
        <b>{event.name}</b>
        <small>{formatDate(event.date)} · {event.venue}</small>
      </div>
    </div>
  );
}

function DiscoverScreen({ events, isIllustrative }) {
  const [featured, next, third] = events;
  return (
    <div
      aria-label="Illustrative Fora Discover screen"
      className="landing-discover-screen"
      role="region"
    >
      <p className="sr-only">
        {isIllustrative
          ? "Illustrative interface. Event examples and availability shown here are samples, not live listings."
          : "Preview of the Fora event discovery interface with current event information."}
      </p>
      <div className="landing-mock-topbar">
        <b><span aria-hidden="true" className="landing-brand-mark">✳</span> Fora</b>
        <nav aria-label="Preview navigation">
          <span className="on">Discover</span><span>Categories</span><span>My bookings</span>
        </nav>
        <span>Log in</span>
      </div>
      <div className="landing-mock-body">
        <div className="landing-mock-copy">
          {isIllustrative && <span className="landing-sample-tag">Illustrative sample</span>}
          <small className="landing-eyebrow">Good things are happening</small>
          <h2>Find your next this-is-why moment.</h2>
          <p>The rooms, stages and ideas worth leaving home for.</p>
          <div className="landing-search-preview" aria-hidden="true">
            <i>Artist, event or venue</i><i>This month</i><span>Search events</span>
          </div>
        </div>
        <HeroEventPreview event={featured} isIllustrative={isIllustrative} />
      </div>
      <div className="landing-mock-list" aria-hidden="true">
        {[next, third].filter(Boolean).map((event) => (
          <div key={getEventKey(event)}>
            <i className={`landing-color-dot landing-color-dot--${event.art || "crowd"}`} />
            <span>{formatDate(event.date)}</span>
            <b>{event.name}</b>
            <span>From {formatPrice(event.ticketPrice)}</span>
          </div>
        ))}
      </div>
      <span className="landing-mock-disclaimer">{isIllustrative ? "Sample interface · not live listings" : "Interface preview"}</span>
    </div>
  );
}

function SceneArtwork({ events, isIllustrative, sceneRef, headlineRef }) {
  const [featured] = events;
  const floatingEvent = featured || sampleEvents[0];

  return (
    <div className="landing-scene" data-landing-scene ref={sceneRef}>
      <div className="landing-stage">
        <div className="landing-headline" ref={headlineRef}>
          <p className="landing-eyebrow">Good things are happening</p>
          <h1 aria-label="Make room for what moves you." className="landing-heading">
            {["Make", "room", "for", "what", "moves", "you."].map((word, index) => (
              <span key={word} style={{ "--word-index": index }}>{word}</span>
            ))}
          </h1>
          <p className="landing-hero-description">
            Find the rooms, stages and ideas worth leaving home for. Your next good story starts with showing up.
          </p>
          <div className="landing-hero-actions">
            <Link className="landing-button landing-button--primary landing-button--large" to="/register">
              Create account
            </Link>
            <Link className="landing-button landing-button--large" to="/discover">
              Browse all events
            </Link>
          </div>
          <p className="landing-hero-note">
            {isIllustrative
              ? "Sample listings shown in the preview are illustrative, not bookable."
              : "Sign in to see current event listings."}
          </p>
        </div>

        <div className="landing-mock-wrap">
          <DiscoverScreen events={events} isIllustrative={isIllustrative} />
        </div>

        <div aria-hidden="true" className="landing-float-card landing-float-card--booking" data-float-card data-x="-560" data-y="150" data-rotation="-5">
          <b>Illustrative booking</b>
          <small>{floatingEvent.name}, {formatDate(floatingEvent.date)}</small>
          <div className="landing-float-actions"><span>View ticket</span><span>Calendar</span></div>
        </div>
        <div aria-hidden="true" className="landing-float-card landing-float-card--seats" data-float-card data-x="310" data-y="-40" data-rotation="4">
          <b>{isIllustrative ? "Sample availability" : `${floatingEvent.seatsAvailable ?? 0} seats available`}</b>
          <small>{isIllustrative ? "Illustrative only" : floatingEvent.name}</small>
          <div className="landing-ticket-bar"><i /></div>
        </div>
        <div aria-hidden="true" className="landing-cursor landing-cursor--purple" data-cursor data-x="-130" data-y="70">
          <div><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 2 20 11l-7 2-3 7z" /></svg><em>Preview guest</em></div>
        </div>
        <div aria-hidden="true" className="landing-cursor landing-cursor--amber" data-cursor data-x="380" data-y="210">
          <div><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 2 20 11l-7 2-3 7z" /></svg><em>Preview guest</em></div>
        </div>
        <p className="landing-scroll-hint" data-scroll-hint>Scroll</p>
      </div>
    </div>
  );
}

function EventUnavailable({ state }) {
  if (state === "sign-in-required") {
    return (
      <p className="landing-state landing-state--sample" role="status">
        Illustrative examples · not live or bookable events. <Link to="/login">Sign in</Link> to see current event listings.
      </p>
    );
  }
  if (state === "error") {
    return <p className="landing-state" role="alert">Event listings are unavailable right now. You can still explore events after signing in.</p>;
  }
  if (state === "empty") {
    return <p className="landing-state">No upcoming events right now. Check back soon for new listings.</p>;
  }
  return <p className="landing-state" role="status">Finding upcoming events…</p>;
}

function EventFeature({ event, isIllustrative, prominent = false }) {
  return (
    <article className={`landing-feature-card${prominent ? " landing-feature-card--primary" : ""}`}>
      <div className="landing-feature-image"><EventArtwork name={event.art || "crowd"} /></div>
      <div className="landing-feature-copy">
        <div className="landing-feature-topline">
          <small>{event.category}</small>
          <b>From {formatPrice(event.ticketPrice)}</b>
        </div>
        <h3><EventTitle event={event} /></h3>
        <small>{formatDate(event.date)} · {event.city || event.venue}</small>
        <div className="landing-progress-row">
          <div className="landing-progress"><i className={isIllustrative ? "landing-progress--sample" : ""} /></div>
          <small>{isIllustrative ? `${event.seatsAvailable} tickets left · sample` : `${event.seatsAvailable ?? "—"} seats available`}</small>
        </div>
        {getEventHref(event) ? (
          <Link className="landing-button" to={getEventHref(event)}>Explore event</Link>
        ) : (
          <span className="landing-sample-caption">Illustrative event · not bookable</span>
        )}
      </div>
    </article>
  );
}

function FeaturedSection({ events, eventState, isIllustrative }) {
  return (
    <section className="landing-section" id="featured">
      <div className="landing-wrap">
        <div className="landing-section-heading landing-reveal">
          <h2 className="landing-heading-small">Featured this week</h2>
          <Link className="landing-text-link" to="/discover">Explore all events</Link>
        </div>
        {eventState === "success" || isIllustrative ? (
          <div className="landing-feature-grid">
            <div className="landing-reveal">
              <EventFeature event={events[0]} isIllustrative={isIllustrative} prominent />
            </div>
            <div className="landing-feature-list landing-reveal">
              {events.slice(1, 3).map((event) => (
                <EventFeature event={event} isIllustrative={isIllustrative} key={getEventKey(event)} />
              ))}
            </div>
          </div>
        ) : <EventUnavailable state={eventState} />}
      </div>
    </section>
  );
}

function getCategoryIcon(index) {
  const paths = [
    <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
    <><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 2v4m6-4v4m-6 12v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4" /></>,
    <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V4h6v3" /></>,
    <><path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v2a3 3 0 0 0 4 3m8-5h4v2a3 3 0 0 1-4 3m-4 3v4m-4 2h8" /></>,
    <><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2.5 1.5-2.5H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z" /></>,
    <><path d="m2 9 10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></>,
  ];
  return paths[index % paths.length];
}

function MoodSection({ categories, isIllustrative, eventState }) {
  return (
    <section className="landing-section landing-section--moods" id="moods">
      <div className="landing-wrap">
        <div className="landing-section-heading landing-reveal">
          <h2 className="landing-heading-small">Explore by mood</h2>
          {isIllustrative && <small className="landing-sample-caption">Illustrative categories</small>}
        </div>
        {categories.length ? (
          <div className="landing-moods landing-reveal">
            {categories.map((category, index) => (
              <Link aria-label={`Explore ${category} events`} className="landing-mood" key={category} to="/discover">
                <svg aria-hidden="true" viewBox="0 0 24 24">{getCategoryIcon(index)}</svg>
                {category}
              </Link>
            ))}
          </div>
        ) : (
          <p className="landing-state">{eventState === "empty" ? "Categories will appear with new listings." : "Sign in to see event categories."}</p>
        )}
      </div>
    </section>
  );
}

function HowItWorks({ event, isIllustrative, categories }) {
  const steps = [
    { title: "Browse freely", description: "Search by artist, event or venue. Sign in when you’re ready to explore current listings." },
    { title: "Book in a few taps", description: "Choose a ticket quantity, review the total, and confirm when you’re sure." },
    { title: "Show up", description: "Your tickets live under My bookings, with the where and when in one place." },
  ];

  return (
    <section aria-label="How the booking journey works" className="landing-stack-section">
      <div className="landing-wrap">
        {steps.map((step, index) => (
          <article className={`landing-stack-card landing-stack-card--${index + 1}`} key={step.title} style={{ "--stack-index": index }}>
            <div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
            <div className="landing-stack-visual">
              {index === 0 && (
                <div aria-hidden="true" className="landing-chips">
                  {(categories.length ? categories.slice(0, 5) : sampleCategories.slice(0, 5)).map((category, chipIndex) => (
                    <span className="landing-chip" key={category} style={{ "--chip-delay": `${chipIndex * -0.55}s` }}>{category}</span>
                  ))}
                </div>
              )}
              {index === 1 && (
                <div className="landing-ticket-preview">
                  {isIllustrative && <small>Illustrative sample</small>}
                  <small>{formatDate(event.date)}</small>
                  <b>{event.name}</b>
                  <small>{isIllustrative ? `${event.seatsAvailable} tickets left · sample` : `${event.seatsAvailable ?? "—"} seats available`}</small>
                  <strong>From {formatPrice(event.ticketPrice)}</strong>
                </div>
              )}
              {index === 2 && (
                <div className="landing-ticket-preview">
                  <small>Sample ticket artwork</small>
                  <b>Your ticket</b>
                  <div aria-hidden="true" className="landing-qr" />
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function EditorialStatement() {
  const statementRef = useRef(null);
  const [revealed, setRevealed] = useState(false);
  const statement = "Your next good story starts with showing up. Find something worth looking forward to, then make it part of your week.";
  const words = statement.split(/\s+/);

  useEffect(() => {
    const target = statementRef.current;
    if (!target) return undefined;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !("IntersectionObserver" in window)) {
      setRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setRevealed(true);
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px -35% 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="landing-tagline">
      <div className="landing-wrap">
        <h2 aria-label={statement} className={`landing-tagline-text${revealed ? " is-revealed" : ""}`} ref={statementRef}>
          {words.map((word, index) => (
            <span aria-hidden="true" className="landing-word" key={`${word}-${index}`} style={{ "--word-delay": `${(index % 7) * 70}ms` }}>
              {word}{index < words.length - 1 ? " " : ""}
            </span>
          ))}
        </h2>
      </div>
    </section>
  );
}

function UpcomingEvent({ event, isIllustrative }) {
  const href = getEventHref(event);
  const content = (
    <>
      <div className="landing-thumb"><EventArtwork name={event.art || "crowd"} /></div>
      <div className="landing-date">{formatDate(event.date)}</div>
      <div className="landing-upcoming-copy">
        <h3>{event.name}</h3>
        <small>{event.venue} · {event.category}</small>
      </div>
      <span className="landing-price">From {formatPrice(event.ticketPrice)}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
    </>
  );

  return href ? (
    <Link aria-label={`View event: ${event.name}`} className="landing-upcoming-row" to={href}>{content}</Link>
  ) : (
    <div aria-label={isIllustrative ? `Illustrative sample event: ${event.name}` : undefined} className="landing-upcoming-row">
      {content}
    </div>
  );
}

function UpcomingSection({ events, eventState, isIllustrative }) {
  return (
    <section className="landing-section landing-section--upcoming" id="upcoming">
      <div className="landing-wrap">
        <div className="landing-section-heading landing-reveal">
          <h2 className="landing-heading-small">Coming up near you</h2>
          {!isIllustrative && eventState === "success" && <small>Upcoming events</small>}
        </div>
        {eventState === "success" || isIllustrative ? (
          <>
            {isIllustrative && (
              <p className="landing-sample-note" role="status">
                Illustrative examples · not live or bookable events. <Link to="/login">Sign in</Link> to see current event listings.
              </p>
            )}
            <div className="landing-upcoming-list landing-reveal">
              {events.slice(0, 4).map((event) => (
                <UpcomingEvent event={event} isIllustrative={isIllustrative} key={getEventKey(event)} />
              ))}
            </div>
          </>
        ) : null}
        <Link className="landing-button landing-upcoming-more" to="/discover">Load more events</Link>
      </div>
    </section>
  );
}

function FrequentlyAskedQuestions() {
  const questions = [
    {
      question: "Can I browse events without an account?",
      answer: "The event listings currently require sign-in. Once signed in, you can browse by name, category, venue, date, and price.",
      open: true,
    },
    {
      question: "Where can I find my tickets after booking?",
      answer: "Open My Bookings after signing in to review your event details, ticket quantity, total, and booking status.",
    },
    {
      question: "Can I cancel a booking?",
      answer: "A booking can be cancelled by its owner before the event starts, while cancellation is available.",
    },
    {
      question: "How do I know where and when an event takes place?",
      answer: "Each listing includes its date, time, and venue when those details are available.",
    },
  ];

  return (
    <section aria-label="Frequently asked questions" className="landing-faq">
      <div className="landing-wrap landing-faq-grid">
        <div>
          <p className="landing-eyebrow landing-reveal">Good to know</p>
          <h2 className="landing-heading-small landing-reveal">A few quick answers.</h2>
        </div>
        <div className="landing-faq-list landing-reveal">
          {questions.map(({ answer, open, question }) => (
            <details key={question} open={open}>
              <summary>
                {question}
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
              </summary>
              <div className="landing-faq-answer"><div><p>{answer}</p></div></div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function useLandingMotion() {
  const sceneRef = useRef(null);
  const headlineRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    const previousScrollPadding = root.style.scrollPaddingTop;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    root.style.scrollBehavior = reducedMotion ? "auto" : "smooth";
    root.style.scrollPaddingTop = "80px";

    function restoreRootScrollStyles() {
      root.style.scrollBehavior = previousScrollBehavior;
      root.style.scrollPaddingTop = previousScrollPadding;
    }

    const scene = sceneRef.current;
    if (!scene || reducedMotion) return restoreRootScrollStyles;

    const screen = scene.querySelector(".landing-discover-screen");
    const headline = headlineRef.current;
    const hint = scene.querySelector("[data-scroll-hint]");
    const floatingCards = [...scene.querySelectorAll("[data-float-card]")];
    const cursors = [...scene.querySelectorAll("[data-cursor]")];
    const stacks = [...document.querySelectorAll(".landing-stack-card")];
    let target = 0;
    let progress = 0;
    let frame = 0;

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    const easeOut = (value) => 1 - ((1 - value) ** 3);

    function draw() {
      frame = 0;
      progress += (target - progress) * 0.1;
      if (Math.abs(target - progress) < 0.0005) progress = target;

      const width = window.innerWidth;
      const scaleToWidth = Math.min(1, (width * 0.94) / 1000);
      const flatten = easeOut(clamp(progress / 0.55, 0, 1));
      const reveal = easeOut(clamp((progress - 0.3) / 0.4, 0, 1));
      const screenScale = (0.6 + 0.4 * flatten) * scaleToWidth;

      if (screen) {
        screen.style.transform = `translate3d(0, ${(1 - flatten) * 38}vh, 0) rotateX(${(1 - flatten) * 58}deg) scale(${screenScale})`;
      }
      if (headline) {
        headline.style.transform = `translate3d(0, ${-progress * 18}vh, 0) scale(${1 - progress * 0.14})`;
        headline.style.opacity = String(1 - clamp(progress / 0.4, 0, 1));
      }
      if (hint) hint.style.opacity = String(1 - clamp(progress / 0.1, 0, 1));

      const floatScale = width < 1200 ? 0.55 : 1;
      floatingCards.forEach((card) => {
        const x = Number(card.dataset.x) * floatScale;
        const y = Number(card.dataset.y);
        const rotation = Number(card.dataset.rotation);
        card.style.opacity = String(reveal);
        card.style.transform = `translate3d(${x * (0.6 + 0.4 * reveal)}px, ${y + (1 - reveal) * 80 - progress * 40}px, 0) rotate(${rotation * reveal}deg) scale(${0.85 + 0.15 * reveal})`;
      });
      cursors.forEach((cursor) => {
        const x = Number(cursor.dataset.x) * floatScale;
        const y = Number(cursor.dataset.y);
        cursor.style.opacity = String(reveal);
        cursor.style.transform = `translate3d(${x - (1 - reveal) * 60}px, ${y + (1 - reveal) * 60}px, 0)`;
      });

      stacks.forEach((card, index) => {
        const next = stacks[index + 1];
        if (!next) return;
        const stickyTop = Number.parseFloat(getComputedStyle(card).top) || 0;
        const stackProgress = clamp(1 - (next.getBoundingClientRect().top - stickyTop) / card.offsetHeight, 0, 1);
        card.style.transform = `scale(${1 - stackProgress * 0.06})`;
        card.style.filter = `brightness(${1 - stackProgress * 0.15})`;
      });

      if (Math.abs(target - progress) >= 0.0005) frame = requestAnimationFrame(draw);
    }

    function measure() {
      const bounds = scene.getBoundingClientRect();
      target = clamp(-bounds.top / Math.max(1, scene.offsetHeight - window.innerHeight), 0, 1);
      if (!frame) frame = requestAnimationFrame(draw);
    }

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      if (frame) cancelAnimationFrame(frame);
      restoreRootScrollStyles();
    };
  }, []);

  return { headlineRef, sceneRef };
}

function useScrollReveals(contentState) {
  useEffect(() => {
    const elements = [...document.querySelectorAll(".landing-reveal")];
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [contentState]);
}

export default function LandingPage() {
  const [events, setEvents] = useState([]);
  const [eventState, setEventState] = useState("loading");
  const { headlineRef, sceneRef } = useLandingMotion();
  useScrollReveals(eventState);

  useEffect(() => {
    let active = true;
    async function fetchEvents() {
      try {
        const { data } = await apiClient.get("/api/events");
        if (!active) return;
        const upcoming = Array.isArray(data?.events) ? data.events : [];
        setEvents(upcoming);
        setEventState(upcoming.length ? "success" : "empty");
      } catch (error) {
        if (!active) return;
        if (error.response?.status === 401) {
          setEventState("sign-in-required");
        } else {
          setEventState("error");
          console.error("Unable to load public event listings", error);
        }
      }
    }
    void fetchEvents();
    return () => {
      active = false;
    };
  }, []);

  const isIllustrative = eventState === "sign-in-required";
  const displayEvents = eventState === "success" ? events : isIllustrative ? sampleEvents : [];
  const eventForVisuals = displayEvents[0] || sampleEvents[0];
  const categories = eventState === "success"
    ? [...new Set(events.map((event) => event.category).filter((category) => typeof category === "string" && category.trim()))]
    : isIllustrative ? sampleCategories : [];

  return (
    <main className="landing-page" id="top">
      <ArtworkDefinitions />
      <SceneArtwork
        events={displayEvents.length ? displayEvents : sampleEvents}
        headlineRef={headlineRef}
        isIllustrative={eventState !== "success"}
        sceneRef={sceneRef}
      />
      <CategoryMarquee categories={categories} isIllustrative={isIllustrative} eventState={eventState} />
      <FeaturedSection events={displayEvents} eventState={eventState} isIllustrative={isIllustrative} />
      <LandingVisual
        alt="Illustrative event booking screen beside a speaker presenting on stage"
        caption="Illustrative booking preview · Event, price, and seat details shown are samples."
        className="landing-image-interlude--booking"
        height={1108}
        src="/images/events_edited.png"
        width={1434}
      />
      <MoodSection categories={categories} isIllustrative={isIllustrative} eventState={eventState} />
      <LandingVisual
        alt="A collage of people enjoying outdoor music, wellness, dining, and other shared experiences"
        className="landing-image-interlude--experiences"
        height={687}
        src="/images/home-banner-new.webp"
        width={721}
      />
      <HowItWorks event={eventForVisuals} isIllustrative={isIllustrative} categories={categories} />
      <EditorialStatement />
      <UpcomingSection events={displayEvents} eventState={eventState} isIllustrative={isIllustrative} />
      <FrequentlyAskedQuestions />
      <section className="landing-cta" id="join">
        <div className="landing-wrap">
          <h2 className="landing-heading">Your next story is out there.</h2>
          <p>Find something worth looking forward to, then make it part of your week.</p>
          <div className="landing-cta-actions">
            <Link className="landing-button landing-button--white landing-button--large" to="/register">Create account</Link>
            <Link className="landing-button landing-button--outline landing-button--large" to="/discover">Explore events</Link>
          </div>
        </div>
      </section>
      <footer className="landing-footer">
        <div className="landing-wrap">
          <div><b>Fora</b><span>Make room for what moves you.</span></div>
          <nav aria-label="Footer navigation">
            <a href="#top">Discover</a>
            <a href="#moods">Categories</a>
            <Link to="/bookings">My bookings</Link>
            <Link to="/login">Log in</Link>
          </nav>
          <span>© {new Date().getFullYear()} Fora</span>
        </div>
      </footer>
    </main>
  );
}

function CategoryMarquee({ categories, isIllustrative, eventState }) {
  const visibleCategories = categories.length ? categories : [];
  return (
    <section aria-label="Event categories" className="landing-marquee" role="region">
      {isIllustrative && <span className="landing-marquee-note">Illustrative categories</span>}
      {visibleCategories.length ? (
        <>
          <ul className="sr-only">
            {visibleCategories.map((category) => <li key={category}>{category}</li>)}
          </ul>
          <div aria-hidden="true" className="landing-marquee-track landing-marquee__track--left">
            {[0, 1].map((copy) => (
              <div className="landing-marquee-group" key={copy}>
                {visibleCategories.map((category) => (
                  <span className="landing-marquee-item" key={`${copy}-${category}`}>
                    {category}<span className="landing-marquee-separator">✳</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="landing-marquee-empty">
          {eventState === "empty" ? "New interests are on the way" : "Find something worth showing up for"}
        </p>
      )}
    </section>
  );
}
