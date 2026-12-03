import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

export default function VolunteerDistributions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDistributions() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/transactions");
      setTransactions(data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load distributions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDistributions();
  }, []);

  async function updateStatus(transaction, status) {
    try {
      setError("");
      await api.patch(`/transactions/${transaction._id}/status`, { status });
      await loadDistributions();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to update distribution status.");
    }
  }

  const active = transactions.filter((transaction) =>
    transaction.transaction_type === "Distribution" &&
    ["Scheduled", "In Progress"].includes(transaction.transaction_status),
  );

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Volunteer</p>
          <h1>Assigned Distributions</h1>
          <p>Deliver allocated items and update the status when delivery is complete.</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {loading ? <p>Loading assigned distributions...</p> : active.length === 0 ? (
        <section className="dashboard-section"><p>You have no active distribution assignments.</p></section>
      ) : (
        <div className="pickup-card-list">
          {active.map((transaction) => {
            const request = transaction.assistance_request_id;
            const receiver = request?.receiver_id;
            const destination = [
              receiver?.house_number,
              receiver?.street,
              receiver?.barangay,
              receiver?.city_municipality,
              receiver?.province,
              receiver?.postal_code,
            ].filter(Boolean).join(", ");
            return (
              <article className="pickup-card" key={transaction._id}>
                <div>
                  <div className="section-header">
                    <div>
                      <h2>{request?.request_reason || "Assistance delivery"}</h2>
                      <p>Receiver: {receiver?.first_name} {receiver?.last_name}</p>
                    </div>
                    <StatusBadge status={transaction.transaction_status} />
                  </div>
                  <p><strong>Scheduled:</strong> {transaction.scheduled_date ? new Date(transaction.scheduled_date).toLocaleString() : "Not scheduled"}</p>
                  <p><strong>Destination:</strong> {destination || "No address on file"}</p>
                  <ul>
                    {transaction.items?.map((item) => (
                      <li key={`${transaction._id}-${item.assistance_item_id}`}>
                        {item.item_name} — {item.quantity} {item.unit}
                      </li>
                    ))}
                  </ul>
                  {transaction.remarks && <p><strong>Note:</strong> {transaction.remarks}</p>}
                </div>
                <div className="pickup-actions">
                  {transaction.transaction_status === "Scheduled" ? (
                    <button className="button" type="button" onClick={() => updateStatus(transaction, "In Progress")}>
                      Start Delivery
                    </button>
                  ) : (
                    <button className="button" type="button" onClick={() => updateStatus(transaction, "Completed")}>
                      Confirm Delivered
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
