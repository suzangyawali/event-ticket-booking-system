import { useState } from "react";
import { Link } from "react-router-dom";

export const MOOD_CATEGORIES = [
  "Food & Drink",
  "Live Music",
  "Talks",
  "Theatre",
  "Workshops",
  "Comedy",
  "Film Nights",
  "Sports",
];

const MOOD_SLOT_BY_KEY = {
  "food & drink": 0,
  "food and drink": 0,
  "live music": 1,
  music: 1,
  talks: 2,
  theatre: 3,
  workshops: 4,
  comedy: 5,
  "film nights": 6,
  sports: 7,
};

const MOOD_SLOT_CONFIGS = [
  { slotClass: "food", size: "md", floatDuration: "6.4s", floatDelay: "-1.4s" },
  { slotClass: "music", size: "lg", floatDuration: "5.4s", floatDelay: "0s" },
  { slotClass: "talks", size: "md", floatDuration: "6.1s", floatDelay: "-2.2s" },
  { slotClass: "theatre", size: "lg", floatDuration: "5.8s", floatDelay: "-0.8s" },
  { slotClass: "workshops", size: "md", floatDuration: "7.0s", floatDelay: "-3.1s" },
  { slotClass: "comedy", size: "lg", floatDuration: "5.6s", floatDelay: "-1.9s" },
  { slotClass: "film", size: "md", floatDuration: "6.7s", floatDelay: "-2.7s" },
  { slotClass: "sports", size: "sm", floatDuration: "7.3s", floatDelay: "-0.5s" },
];

const FALLBACK_SLOT_ORDER = [0, 3, 1, 2, 6, 4, 7, 5];

const ORBIT_DOTS = [
  { cx: 191, cy: 148, r: 3.5, delay: "0s", duration: "4.6s" },
  { cx: 118, cy: 226, r: 2.5, delay: "-1.3s", duration: "5.4s" },
  { cx: 85, cy: 337, r: 3, delay: "-2.4s", duration: "4.9s" },
  { cx: 191, cy: 526, r: 4, delay: "-0.8s", duration: "5.8s" },
  { cx: 889, cy: 148, r: 3.5, delay: "-1.9s", duration: "5.1s" },
  { cx: 995, cy: 337, r: 4, delay: "-3.0s", duration: "4.7s" },
  { cx: 962, cy: 448, r: 2.5, delay: "-0.4s", duration: "5.6s" },
  { cx: 889, cy: 526, r: 3, delay: "-2.2s", duration: "5.2s" },
];

export function CategoryIcon({ category }) {
  const key = category.trim().toLowerCase();

  if (key.includes("food") || key.includes("drink") || key.includes("dining")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M7 3v7a3 3 0 0 0 3 3v8M7 3v4M10 3v4M16 3v18M16 3a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3" />
      </svg>
    );
  }
  if (key.includes("music") || key.includes("concert")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M9 18V5l11-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="17" cy="16" r="3" />
      </svg>
    );
  }
  if (key.includes("tech")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <path d="M9 2v4m6-4v4m-6 12v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4" />
      </svg>
    );
  }
  if (key.includes("talk") || key.includes("conference")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M9 7V4h6v3" />
      </svg>
    );
  }
  if (key.includes("theatre") || key.includes("theater") || key.includes("art")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M4 5h8v6a4 4 0 0 1-8 0zM12 7h8v6a4 4 0 0 1-8 0" />
        <path d="M7 9h2m6 2h2" />
      </svg>
    );
  }
  if (key.includes("workshop") || key.includes("craft")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3m0 14v3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M2 12h3m14 0h3M4.9 19.1 7 17m10-10 2.1-2.1" />
      </svg>
    );
  }
  if (key.includes("comedy")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 10h.01M15 10h.01M8.5 14a4 4 0 0 0 7 0z" />
      </svg>
    );
  }
  if (key.includes("film") || key.includes("cinema") || key.includes("movie")) {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <rect x="3" y="6" width="13" height="12" rx="2" />
        <path d="m16 10 5-3v10l-5-3z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <path d="m12 7 3.5 2.5-1.3 4h-4.4l-1.3-4zM12 3v4m8.5 5-5-2.5M17 19.5l-2.8-6M7 19.5l2.8-6M3.5 12l5-2.5" />
    </svg>
  );
}

function getSlotConfig(category, index, usedSlots) {
  const preferred = MOOD_SLOT_BY_KEY[category.trim().toLowerCase()];
  if (preferred !== undefined && !usedSlots.has(preferred)) {
    usedSlots.add(preferred);
    return MOOD_SLOT_CONFIGS[preferred];
  }

  const fallbackSlot = FALLBACK_SLOT_ORDER.find((slot) => !usedSlots.has(slot));
  if (fallbackSlot !== undefined) {
    usedSlots.add(fallbackSlot);
    return MOOD_SLOT_CONFIGS[fallbackSlot];
  }

  return {
    slotClass: "overflow",
    size: "md",
    floatDuration: `${5.6 + (index % 4) * 0.45}s`,
    floatDelay: `${(index % 5) * -0.7}s`,
  };
}

function MoodPillLink({ category, isSelected, onSelect, size }) {
  const targetHref = `/discover?category=${encodeURIComponent(category)}`;

  return (
    <Link
      aria-current={isSelected ? "true" : undefined}
      aria-label={`Explore ${category} events`}
      className={`landing-mood-pill landing-mood-pill--${size}${
        isSelected ? " landing-mood-pill--selected" : ""
      }`}
      data-category={category}
      data-selected={isSelected ? "true" : "false"}
      onClick={(event) => onSelect(category, event)}
      to={targetHref}
    >
      <CategoryIcon category={category} />
      <span>{category}</span>
    </Link>
  );
}

export function ExploreByMood({
  categories = [],
  eventState,
  isIllustrative = false,
  onSelectCategory,
  selectedCategory: controlledSelectedCategory,
}) {
  const [internalSelectedCategory, setInternalSelectedCategory] = useState("");
  const activeCategory = controlledSelectedCategory ?? internalSelectedCategory;
  const usedSlots = new Set();
  const orbitalCategories = categories.slice(0, MOOD_SLOT_CONFIGS.length);
  const overflowCategories = categories.slice(MOOD_SLOT_CONFIGS.length);

  function handleSelect(category, event) {
    setInternalSelectedCategory(category);
    if (onSelectCategory) {
      onSelectCategory(category, event);
    }
  }

  return (
    <section
      aria-labelledby="moods-heading"
      className="landing-section landing-section--moods"
      id="moods"
    >
      <div className="landing-wrap">
        <div className="landing-mood-header landing-reveal">
          <div>
            <p className="landing-eyebrow">Find your kind of moment</p>
            <h2 className="landing-heading-small" id="moods-heading">
              Explore by mood
            </h2>
          </div>
          <div className="landing-mood-kicker">
            <span className="landing-mood-kicker-label">
              Pick a mood
              <span aria-hidden="true" className="landing-mood-kicker-rule" />
            </span>
            {isIllustrative && (
              <small className="landing-sample-caption">Illustrative categories</small>
            )}
          </div>
        </div>

        <div className="landing-mood-stage landing-reveal">
          {orbitalCategories.length > 0 && (
            <svg
              aria-hidden="true"
              className="landing-mood-orbit"
              focusable="false"
              preserveAspectRatio="xMidYMid meet"
              viewBox="0 0 1080 674"
            >
              <ellipse
                className="landing-mood-orbit-path"
                cx="540"
                cy="337"
                fill="none"
                rx="465"
                ry="285"
              />
              {ORBIT_DOTS.map((dot, dotIndex) => (
                <circle
                  className="landing-mood-orbit-dot"
                  cx={dot.cx}
                  cy={dot.cy}
                  key={dotIndex}
                  r={dot.r}
                  style={{
                    "--orbit-dot-delay": dot.delay,
                    "--orbit-dot-duration": dot.duration,
                  }}
                />
              ))}
            </svg>
          )}

          {orbitalCategories.length > 0 ? (
            <ul aria-label="Event categories by mood" className="landing-mood-pills">
              {orbitalCategories.map((category, index) => {
                const slot = getSlotConfig(category, index, usedSlots);

                return (
                  <li
                    className={`landing-mood-slot landing-mood-slot--${slot.slotClass}`}
                    key={category}
                    style={{
                      "--mood-float-delay": slot.floatDelay,
                      "--mood-float-duration": slot.floatDuration,
                    }}
                  >
                    <MoodPillLink
                      category={category}
                      isSelected={activeCategory === category}
                      onSelect={handleSelect}
                      size={slot.size}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="landing-state landing-mood-empty">
              {eventState === "empty"
                ? "Categories will appear with new listings."
                : "Sign in to see event categories."}
            </p>
          )}

          <figure className="landing-mood-collage">
            <img
              alt="A collage of people enjoying outdoor music, wellness, dining, and other shared experiences"
              decoding="async"
              height={687}
              loading="lazy"
              src="/images/home-banner-new.webp"
              width={721}
            />
          </figure>
        </div>

        {overflowCategories.length > 0 && (
          <ul aria-label="More event categories" className="landing-mood-overflow-list">
            {overflowCategories.map((category) => (
              <li key={category}>
                <MoodPillLink
                  category={category}
                  isSelected={activeCategory === category}
                  onSelect={handleSelect}
                  size="sm"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
