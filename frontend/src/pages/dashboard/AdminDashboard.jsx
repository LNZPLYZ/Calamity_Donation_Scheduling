import { useNavigate } from "react-router-dom";

export default function AdminDashboard({ children, className = "" }) {
  const navigate = useNavigate();

  return (
    <main className={`page-container ${className}`.trim()}>
      <section className="welcome-card">
        <h2>Administrator Dashboard</h2>
        <p>Manage users, donations, transactions, and distribution.</p>
        <button className="button" type="button" onClick={() => navigate("/admin/calamities")}>
          Manage Calamities
        </button>
        <button className="button" type="button" onClick={() => navigate("/admin/assistance-requests")}>
          Review Assistance Requests
        </button>
        <button className="button" type="button" onClick={() => navigate("/admin/pickups")}>
          Schedule Donation Pickups
        </button>
        <button className="button" type="button" onClick={() => navigate("/admin/distributions")}>
          Receive & Distribute Donations
        </button>
      </section>

      {children}
    </main>
  );
}