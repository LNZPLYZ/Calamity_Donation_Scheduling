import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

export default function VolunteerPickups() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPickups() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/transactions");
      setTransactions(data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load assigned pickups.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPickups();
  }, []);

  async function updateStatus(transaction, status) {
    try {
      setError("");
      await api.patch(`/transactions/${transaction._id}/status`, { status });
      await loadPickups();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to update pickup status.");
    }
  }

  const activePickups = transactions.filter((transaction) =>
    transaction.transaction_type === "Pickup" &&
    ["Scheduled", "In Progress"].includes(transaction.transaction_status),
  );

  return (
    <main className="page-container">
      <div className="volunteer-page-header">
        <div>
          <p className="eyebrow">My assignments / Pickup details</p>
          <h1>Assigned Donation Pickups</h1>
          <p>Start collection when you arrive, then record completion.</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {loading ? <p>Loading assigned pickups...</p> : activePickups.length === 0 ? (
        <section className="dashboard-section"><p>You have no active pickup assignments.</p></section>
      ) : (
        <div className="pickup-card-list">
          {activePickups.map((transaction) => {
            const donation = transaction.donation_id;
            const address = [
              donation?.pickup_house_number,
              donation?.pickup_street,
              donation?.pickup_barangay,
              donation?.pickup_city_municipality,
              donation?.pickup_province,
              donation?.pickup_postal_code,
            ].filter(Boolean).join(", ");
            return (
              <article className="pickup-card" key={transaction._id}>
                <div className="section-header">
                  <div>
                    <h2>Pickup {transaction._id}</h2>
                    <p>Donor: {donation?.donor_id?.first_name} {donation?.donor_id?.last_name}</p>
                  </div>
                  <StatusBadge status={transaction.transaction_status} />
                </div>
                <p><strong>Scheduled:</strong> {transaction.scheduled_date ? new Date(transaction.scheduled_date).toLocaleString() : "Not scheduled"}</p>
                <p><strong>Pickup address:</strong> {address || "No address provided"}</p>
                <p><strong>Items:</strong> {donation?.items?.map((item) => `${item.item_name} (${item.quantity} ${item.unit || ""})`).join(", ") || "No items listed"}</p>
                {transaction.remarks && <p><strong>Note:</strong> {transaction.remarks}</p>}
                <div className="pickup-actions">
                  {transaction.transaction_status === "Scheduled" ? (
                    <button className="button" type="button" onClick={() => updateStatus(transaction, "In Progress")}>
                      Start Pickup
                    </button>
                  ) : (
                    <button className="button" type="button" onClick={() => updateStatus(transaction, "Completed")}>
                      Mark Collected
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
