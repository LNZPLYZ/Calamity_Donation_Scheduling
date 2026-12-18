import { Link } from 'react-router-dom';

export default function AuthLayout({ children }) {
  return (
    <main className="auth-layout">
      <aside className="auth-purpose-panel" aria-label="About Relief">
        <Link className="auth-brand" to="/" aria-label="Relief home">
          <span className="auth-brand-mark" aria-hidden="true">
            <span>+</span>
          </span>
          <span className="auth-brand-copy">
            <strong>relief</strong>
            <small>DONATION &amp; PICKUP</small>
          </span>
        </Link>

        <div className="auth-purpose-copy">
          <h2>
            Good intentions.<br />
            Thoughtful action.<br />
            Real accountability.
          </h2>
          <p>
            A shared workspace for donors, volunteers, and relief teams—
            from the first donation to a verified receipt.
          </p>
        </div>

        <div className="auth-process-list">
          <div className="auth-process-item">
            <span>01</span>
            <div>
              <strong>Give essential goods</strong>
              <p>Choose a calamity and record your donation.</p>
            </div>
          </div>
          <div className="auth-process-item">
            <span>02</span>
            <div>
              <strong>Coordinate a pickup</strong>
              <p>An assigned volunteer collects your goods.</p>
            </div>
          </div>
          <div className="auth-process-item">
            <span>03</span>
            <div>
              <strong>Verify the handoff</strong>
              <p>Relief staff independently check every item.</p>
            </div>
          </div>
        </div>

        <p className="auth-purpose-footer">Organized relief. Accountable giving.</p>
      </aside>

      <section className="auth-form-panel">
        <div className="auth-form-column">{children}</div>
        <p className="auth-form-footer">
          Calamity Donation Management &amp; Pickup Scheduling
        </p>
      </section>
    </main>
  );
}
