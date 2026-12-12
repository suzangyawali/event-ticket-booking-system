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

export function SiteNavigation({ authenticated = false, isAdmin = false }) {
  const headerClassName = [
    "grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-2 border-b border-rule bg-paper px-3 text-ink sm:gap-x-4 sm:px-6 lg:px-12",
    authenticated ? "sm:grid-cols-[auto_1fr]" : "sm:grid-cols-[1fr_auto_1fr]",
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
        className="col-span-2 row-start-2 flex min-h-12 items-stretch justify-center border-t border-rule sm:col-span-1 sm:row-start-1 sm:min-h-16 sm:border-t-0"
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

      {!authenticated && (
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
