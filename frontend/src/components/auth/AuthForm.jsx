import { NavLink } from "react-router-dom";

export function AuthForm({
  isRegister,
  busy,
  error,
  message,
  onSubmit,
}) {
  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const values = Object.fromEntries(new FormData(formElement).entries());
    await onSubmit(values, formElement);
  }

  return (
    <>
      <nav className="mode-switch" aria-label="Account action">
        <NavLink
          to="/login"
          className={({ isActive }) => (isActive ? "mode-active" : "")}
        >
          Sign in
        </NavLink>
        <NavLink
          to="/register"
          className={({ isActive }) => (isActive ? "mode-active" : "")}
        >
          Create account
        </NavLink>
      </nav>

      <form className="auth-form" onSubmit={handleSubmit}>
        {isRegister && (
          <label>
            Your name
            <input autoComplete="name" name="name" placeholder="e.g. Alex Morgan" required />
          </label>
        )}
        <label>
          Email address
          <input
            autoComplete="email"
            name="email"
            placeholder="you@example.com"
            required
            type="email"
          />
        </label>
        <label>
          Password
          <input
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 8 : undefined}
            name="password"
            placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
            required
            type="password"
          />
        </label>
        {message && <p className="notice" role="status">{message}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button" disabled={busy} type="submit">
          {busy ? "Please wait…" : isRegister ? "Create my account" : "Sign in"}
        </button>
      </form>
    </>
  );
}
