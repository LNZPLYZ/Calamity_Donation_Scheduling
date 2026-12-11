import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api.js";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";

export default function AdminDashboard({ children, className = "" }) {
  const navigate = useNavigate();
  const [donations, setDonations] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/donations"), api.get("/transactions")])
      .then(([donationResult, transactionResult]) => {
        setDonations(donationResult.data.data || []);
        setTransactions(transactionResult.data.data || []);
      })
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ||
            "Failed to load administrator overview.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const pendingPickups = donations.filter(
    (donation) => donation.donation_status === "Pending",
  ).length;
  const scheduledPickups = transactions.filter(
    (transaction) =>
      transaction.transaction_type === "Pickup" &&
      ["Scheduled", "In Progress"].includes(transaction.transaction_status),
  ).length;
  const received = donations.filter(
    (donation) => donation.donation_status === "Received",
  ).length;

  return (
    <main className={`page-container ${className}`.trim()}>
      <div className="admin-page-header">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>A clearer view. A stronger response.</h1>
          <p>
            Coordinate donations, pickups, and verified deliveries in one place.
          </p>
        </div>
        <button
          className="admin-primary-button"
          type="button"
          onClick={() => navigate("/admin/calamities")}
        >
          + Create calamity
        </button>
      </div>

      <ErrorMessage message={error} />
      <div className="admin-stats">
        <article>
          <h3>Total donations</h3>
          <strong>{loading ? "..." : donations.length}</strong>
          <p>All recorded donations</p>
        </article>
        <article>
          <h3>Pending pickups</h3>
          <strong>{loading ? "..." : pendingPickups}</strong>
          <p>Donations awaiting scheduling</p>
        </article>
        <article>
          <h3>Scheduled pickups</h3>
          <strong>{loading ? "..." : scheduledPickups}</strong>
          <p>Confirmed and assigned</p>
        </article>
        <article>
          <h3>Confirmed receipts</h3>
          <strong>{loading ? "..." : received}</strong>
          <p>Independently verified</p>
        </article>
      </div>

      <div className="admin-overview-grid">
        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <h2>Pickup requests</h2>
              <p>Review incoming requests and coordinate the next step.</p>
            </div>
            <button
              type="button"
              className="admin-text-button"
              onClick={() => navigate("/admin/pickups")}
            >
              View all →
            </button>
          </div>
          {donations.filter(
            (donation) => donation.donation_status === "Pending",
          ).length === 0 ? (
            <div className="admin-empty">No pickup requests yet</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Donation</th>
                    <th>Requested date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {donations
                    .filter((donation) => donation.donation_status === "Pending")
                    .slice(0, 5)
                    .map((donation) => (
                      <tr key={donation._id}>
                        <td>{donation._id}</td>
                        <td>
                          {donation.donation_date
                            ? new Date(
                                donation.donation_date,
                              ).toLocaleDateString()
                            : "—"}
                        </td>
                        <td>
                          <StatusBadge status={donation.donation_status} />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-text-button"
                            onClick={() =>
                              navigate(`/admin/donations/${donation._id}/review`)
                            }
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="admin-accountability">
        <h2>Accountability at every handoff</h2>
        <p>
          Donated → Scheduled → Collected by volunteer → Verified by receiver
        </p>
      </section>

      {children}
    </main>
  );
}
