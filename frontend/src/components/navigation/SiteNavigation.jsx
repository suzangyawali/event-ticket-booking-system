import { useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";

const navigationLinkClassName = ({ isActive }) =>
  [
    "inline-flex items-center border-b-2 px-4 text-sm font-medium no-underline transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-fora-purple",
    isActive
      ? "border-fora-purple text-fora-purple"
      : "border-transparent text-muted-ink hover:text-fora-purple",
  ].join(" ");

const accountLinkClassName =
  "inline-flex min-h-10 items-center justify-center border border-rule px-3 text-sm font-medium text-ink no-underline transition-colors hover:border-fora-purple hover:text-fora-purple motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple sm:px-4";

const createAccountLinkClassName =
  "inline-flex min-h-10 items-center justify-center bg-fora-purple px-3 text-sm font-medium text-white no-underline transition-colors hover:bg-[#65358f] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple sm:px-4";

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function AccountControl({ onSignOut, signingOut, user }) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const name = user.name?.trim() || "Account";
  const accountType = user.role === "ADMIN" ? "Administrator" : "Attendee";

  async function handleSignOut() {
    if (await onSignOut()) {
      setIsOpen(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  }

  return (
    <div
      className="relative col-start-2 row-start-1 justify-self-end sm:col-start-3"
      onKeyDown={handleKeyDown}
    >
      <button
        aria-controls="authenticated-account-details"
        aria-expanded={isOpen}
        aria-label={`Open account menu for ${name}`}
        className="inline-flex min-h-12 max-w-full items-center gap-2 rounded-sm text-left text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple sm:gap-3"
        onClick={() => setIsOpen((open) => !open)}
        ref={triggerRef}
        type="button"
      >
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f3ede4] text-xs font-medium text-ink"
        >
          {getInitials(name) || "U"}
        </span>
        <span className="min-w-0">
          <span className="block max-w-32 truncate text-sm font-medium sm:max-w-48">{name}</span>
          <span className="block text-xs text-muted-ink">Account</span>
        </span>
        <svg aria-hidden="true" className="size-4 shrink-0 text-muted-ink" viewBox="0 0 20 20">
          <path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>

      {isOpen && (
        <section
          aria-label="Account details"
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] border border-rule bg-paper p-4 shadow-lg"
          id="authenticated-account-details"
        >
          <p className="font-medium text-ink">{name}</p>
          {user.email && <p className="mt-1 break-all text-sm text-muted-ink">{user.email}</p>}
          <p className="mt-2 text-xs text-muted-ink">{accountType}</p>
          <div className="mt-4 border-t border-rule pt-3">
            <button
              className="inline-flex min-h-10 w-full items-center text-left text-sm font-medium text-ink hover:text-fora-purple focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:opacity-60"
              disabled={signingOut}
              onClick={handleSignOut}
              type="button"
            >
              Sign out
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

export function SiteNavigation({ user, onSignOut, signingOut = false, landingPage = false }) {
  const authenticated = Boolean(user);
  const isAdmin = user?.role === "ADMIN";
  if (landingPage && !authenticated) {
    return (
      <header className="landing-site-header">
        <div className="landing-nav-wrap">
          <Link aria-label="Fora home" className="landing-logo" to="/">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path d="M12 1v22M1 12h22M4.22 4.22l15.56 15.56m0-15.56L4.22 19.78" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="4" fill="currentColor" />
            </svg>
            <span>fora</span>
          </Link>
          <nav aria-label="Main navigation" className="landing-nav">
            <a href="#top">Discover</a>
            <a href="#moods">Categories</a>
            <Link to="/bookings">My bookings</Link>
          </nav>
          <div className="landing-header-actions">
            <Link className="landing-button" to="/login">Log in</Link>
            <Link className="landing-button landing-button--primary" to="/register">Create account</Link>
          </div>
        </div>
      </header>
    );
  }

  const headerClassName = [
    "grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-2 border-b border-rule bg-paper px-3 text-ink sm:gap-x-4 sm:px-6 lg:px-12",
    authenticated ? "sm:grid-cols-[auto_minmax(0,1fr)_auto]" : "sm:grid-cols-[1fr_auto_1fr]",
  ].join(" ");

  return (
    <header className={headerClassName}>
      <Link
        aria-label="Fora home"
        className="inline-flex min-w-0 items-center gap-2 text-xl font-semibold tracking-tight text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fora-purple"
        to={authenticated ? "/discover" : "/"}
      >
        <span aria-hidden="true" className="text-2xl leading-none text-fora-purple">
          ✳
        </span>
        <span>Fora</span>
      </Link>

      <nav
        aria-label="Main navigation"
        className="col-span-2 row-start-2 flex min-h-12 items-stretch justify-center border-t border-rule sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:min-h-16 sm:border-t-0"
      >
        <NavLink className={navigationLinkClassName} end to={authenticated ? "/discover" : "/"}>
          Discover
        </NavLink>
        {authenticated && (
          <NavLink className={navigationLinkClassName} to="/bookings">
            My Bookings
          </NavLink>
        )}
        {authenticated && isAdmin && (
          <NavLink className={navigationLinkClassName} to="/admin/events">
            Manage events
          </NavLink>
        )}
      </nav>

      {authenticated ? (
        <AccountControl onSignOut={onSignOut} signingOut={signingOut} user={user} />
      ) : (
        <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-1 sm:col-start-3 sm:gap-3">
          <NavLink className={accountLinkClassName} to="/login">
            Log in
          </NavLink>
          <NavLink className={createAccountLinkClassName} to="/register">
            Create account
          </NavLink>
        </div>
      )}
    </header>
  );
}
