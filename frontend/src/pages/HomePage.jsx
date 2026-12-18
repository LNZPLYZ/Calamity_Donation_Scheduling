import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function HomePage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <main className="guest-splash">
      <aside className="guest-splash-aside">
        <Link className="guest-splash-brand" to="/" aria-label="Relief home">
          <span className="guest-splash-brand-mark" aria-hidden="true">
            <span>+</span>
          </span>
          <span className="guest-splash-brand-copy">
            <strong>relief</strong>
            <small>DONATION &amp; PICKUP</small>
          </span>
        </Link>

        <section className="guest-splash-hero">
          <h1>Good intentions.<br />Real relief.</h1>
          <p>A shared workspace for donors, volunteers, and relief teams.</p>
        </section>

        <section className="guest-splash-steps" aria-label="How the process works">
          <h2>FROM DONATION TO RECEIPT</h2>
          <div className="guest-splash-step-list">
            <div><span>01</span><strong>Donate goods</strong></div>
            <div><span>02</span><strong>Schedule pickup</strong></div>
            <div><span>03</span><strong>Verify receipt</strong></div>
          </div>
        </section>
      </aside>

      <section className="guest-splash-welcome">
        <div className="guest-splash-content">
          <p className="guest-splash-eyebrow">WELCOME</p>
          <h2>Welcome to relief.</h2>
          <p className="guest-splash-description">
            Donate essential goods, schedule a pickup, and follow your donation
            through to a verified receipt.
          </p>
          <div className="guest-splash-actions">
            <Link className="guest-splash-primary" to="/signup">
              Create a donor account <span aria-hidden="true">→</span>
            </Link>
            <Link className="guest-splash-secondary" to="/login">
              Sign in
            </Link>
          </div>
        </div>
        <p className="guest-splash-footer">
          Calamity Donation Management &amp; Pickup Scheduling
        </p>
      </section>
    </main>
  );
}
