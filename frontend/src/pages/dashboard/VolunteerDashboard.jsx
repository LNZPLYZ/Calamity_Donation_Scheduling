import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api.js";
import LoadingIndicator from "../../components/common/LoadingIndicator.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";

export default function VolunteerDashboard({ children, className = "" }) {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/transactions");
        setTransactions((data.data || []).filter((item) => item.transaction_type === "Pickup"));
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Failed to load volunteer assignments.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const scheduled = transactions.filter((item) => item.transaction_status === "Scheduled").length;
  const inProgress = transactions.filter((item) => item.transaction_status === "In Progress").length;
  const completed = transactions.filter((item) => item.transaction_status === "Completed").length;
  const nextPickup = transactions
    .filter((item) => ["Scheduled", "In Progress"].includes(item.transaction_status))
    .sort((a, b) => new Date(a.scheduled_date || 0) - new Date(b.scheduled_date || 0))[0];

  return (
    <main className={`page-container ${className}`.trim()}>
      <div className="volunteer-page-header">
        <div>
          <p className="eyebrow">Volunteer / Overview</p>
          <h1>Your time moves relief forward.</h1>
          <p>A focused overview of assignments and collection activity.</p>
        </div>
        <button className="volunteer-primary-button" type="button" onClick={() => navigate("/volunteer/pickups")}>
          View my assignments →
        </button>
      </div>

      <ErrorMessage message={error} />

      <section className="volunteer-banner">
        <div>
          <h2>One pickup. One meaningful handoff.</h2>
          <p>Review details, collect goods, and keep the team informed.</p>
        </div>
        <p>Only pickups assigned to the signed-in account appear here.</p>
      </section>

      <div className="volunteer-stats">
        <article>
          <h3>Pending assignments</h3>
          <strong>{loading ? "..." : inProgress + scheduled}</strong>
          <p>Assigned, not yet started</p>
        </article>
        <article>
          <h3>Scheduled pickups</h3>
          <strong>{loading ? "..." : scheduled}</strong>
          <p>Upcoming confirmed schedules</p>
        </article>
        <article>
          <h3>Collected pickups</h3>
          <strong>{loading ? "..." : completed}</strong>
          <p>Physically collected by you</p>
        </article>
      </div>

      {loading ? <LoadingIndicator /> : (
        <div className="volunteer-overview-grid">
          <section className="volunteer-card">
            <h2>Your next pickup</h2>
            {nextPickup ? (
              <div>
                <h3>{nextPickup._id}</h3>
                <p>{nextPickup.scheduled_date ? new Date(nextPickup.scheduled_date).toLocaleString() : "Schedule not confirmed"}</p>
                <button type="button" className="volunteer-text-button" onClick={() => navigate("/volunteer/pickups")}>
                  View pickup →
                </button>
              </div>
            ) : (
              <div className="volunteer-empty">
                <h3>Ready when you’re assigned.</h3>
                <p>An administrator assigns your next pickup request.</p>
              </div>
            )}
          </section>

          <section className="volunteer-card">
            <h2>Recent activity</h2>
            {completed === 0 ? (
              <div className="volunteer-empty">
                <h3>No activity yet</h3>
                <p>Progress updates and collected pickups will appear here.</p>
              </div>
            ) : (
              <p>{completed} collected pickup(s)</p>
            )}
          </section>
        </div>
      )}

      {children}
    </main>
  );
}
