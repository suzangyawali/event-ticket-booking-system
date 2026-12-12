export function AuthLayout({ title, description, children }) {
  return (
    <main className="page-shell">
      <section className="auth-card">
        <div className="brand-mark" aria-hidden="true">g</div>
        <p className="eyebrow">GATHER · EVENT TICKETS</p>
        <h1>{title}</h1>
        <p className="muted">{description}</p>
        {children}
        <p className="fine-print">Your next unforgettable night starts here.</p>
      </section>
    </main>
  );
}
