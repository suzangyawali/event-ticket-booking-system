import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";

export function AuthenticatedWelcome() {
  const navigate = useNavigate();
  const { busy, signOut, user } = useAuth();

  async function handleSignOut() {
    if (await signOut()) {
      navigate("/login", { replace: true });
    }
  }

  return (
    <main className="page-shell">
      <section className="welcome-card">
        <div className="brand-mark" aria-hidden="true">g</div>
        <p className="eyebrow">GATHER · EVENT TICKETS</p>
        <h1>{user.name ? `You’re in, ${user.name}.` : "You’re signed in."}</h1>
        <p className="muted">
          Your account is ready. Event discovery and booking are the next parts of this app.
        </p>
        <div className="account-row">
          <span className="avatar">{user.name?.slice(0, 1).toUpperCase() || "U"}</span>
          <div>
            <strong>{user.name || "Account"}</strong>
            <span className="account-detail">
              {user.email || user.id} · {user.role}
            </span>
          </div>
        </div>
        <button
          className="button button-secondary"
          disabled={busy}
          onClick={handleSignOut}
          type="button"
        >
          {busy ? "Please wait…" : "Sign out"}
        </button>
      </section>
    </main>
  );
}
