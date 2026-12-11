import { useState } from "react";
import { getCurrentUser, login, register } from "./api.js";

export default function App() {
  const [mode, setMode] = useState("login");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const values = Object.fromEntries(form.entries());

    try {
      if (mode === "register") {
        await register(values);
        formElement.reset();
        setMode("login");
        setMessage("Account created. Sign in to continue.");
      } else {
        const result = await login(values);
        const current = await getCurrentUser(result.token);
        setToken(result.token);
        setUser({ ...result.user, ...current.user });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    setToken("");
    setUser(null);
    setMessage("");
    setMode("login");
  }

  if (user && token) {
    return (
      <main className="page-shell">
        <section className="welcome-card">
          <div className="brand-mark" aria-hidden="true">g</div>
          <p className="eyebrow">GATHER · EVENT TICKETS</p>
          <h1>You’re in, {user.name}.</h1>
          <p className="muted">
            Your account is ready. Event discovery and booking are the next parts of this app.
          </p>
          <div className="account-row">
            <span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span>
            <div>
              <strong>{user.name}</strong>
              <span className="account-detail">{user.email} · {user.role}</span>
            </div>
          </div>
          <button className="button button-secondary" onClick={signOut}>Sign out</button>
        </section>
      </main>
    );
  }

  const isRegister = mode === "register";

  return (
    <main className="page-shell">
      <section className="auth-card">
        <div className="brand-mark" aria-hidden="true">g</div>
        <p className="eyebrow">GATHER · EVENT TICKETS</p>
        <h1>{isRegister ? "Make room for more." : "Good to see you."}</h1>
        <p className="muted">
          {isRegister
            ? "Create an account to find your next live experience."
            : "Sign in and get back to the moments that matter."}
        </p>

        <div className="mode-switch" role="tablist" aria-label="Account action">
          <button
            aria-selected={!isRegister}
            className={!isRegister ? "mode-active" : ""}
            onClick={() => { setMode("login"); setError(""); setMessage(""); }}
            role="tab"
            type="button"
          >
            Sign in
          </button>
          <button
            aria-selected={isRegister}
            className={isRegister ? "mode-active" : ""}
            onClick={() => { setMode("register"); setError(""); setMessage(""); }}
            role="tab"
            type="button"
          >
            Create account
          </button>
        </div>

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

        <p className="fine-print">Your next unforgettable night starts here.</p>
      </section>
    </main>
  );
}
