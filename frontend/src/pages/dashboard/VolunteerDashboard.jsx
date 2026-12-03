import { useNavigate } from "react-router-dom";

export default function VolunteerDashboard({ children, className = "" }) {
  const navigate = useNavigate();

  return (
    <main className={`page-container ${className}`.trim()}>
      <section className="welcome-card">
        <h2>Volunteer Dashboard</h2>
        <p>View assigned tasks and volunteer activities.</p>
        <button className="button" type="button" onClick={() => navigate("/volunteer/assignments")}>
          View Assigned Requests
        </button>
        <button className="button" type="button" onClick={() => navigate("/volunteer/pickups")}>
          View Donation Pickups
        </button>
        <button className="button" type="button" onClick={() => navigate("/volunteer/distributions")}>
          View Assigned Distributions
        </button>
      </section>

      {children}
    </main>
  );
}
