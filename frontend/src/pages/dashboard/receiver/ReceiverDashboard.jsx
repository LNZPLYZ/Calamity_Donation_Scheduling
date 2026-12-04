import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import LoadingIndicator from "../../../components/common/LoadingIndicator.jsx";
import ErrorMessage from "../../../components/common/ErrorMessage.jsx";
import api from "../../../services/api.js";
import "./ReceiverDashboard.css";

export default function ReceiverDashboard() {
  const navigate = useNavigate();
  const [queue, setQueue] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [queueResponse, receiptResponse] = await Promise.all([
          api.get("/transactions/receiving-queue"),
          api.get("/transactions/receipts"),
        ]);
        setQueue(queueResponse.data.data || []);
        setReceipts(receiptResponse.data.data || []);
      } catch (error) {
        setErrorMessage(error.response?.data?.message || "Failed to load the receiver dashboard.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="receiver-dashboard">
      <div className="receiver-dashboard-header">
        <div>
          <p className="eyebrow">Receiver / Overview</p>
          <h1>Every item deserves an accurate record.</h1>
          <p>Review delivered goods, verify quantities, and maintain receipts.</p>
        </div>
        <button className="receiver-action-button" type="button" onClick={() => navigate("/receiver/receipts")}>
          Receipt history →
        </button>
      </div>

      <div className="receiver-stats">
        <div className="receiver-stat-card">
          <h3>Awaiting verification</h3>
          <h2>{loading ? "..." : queue.length}</h2>
        </div>
        <div className="receiver-stat-card">
          <h3>Confirmed receipts</h3>
          <h2>{loading ? "..." : receipts.length}</h2>
        </div>
        <div className="receiver-stat-card">
          <h3>Received donation summary</h3>
          <h2>—</h2>
        </div>
      </div>

      <ErrorMessage message={errorMessage} />
      {loading ? <LoadingIndicator /> : (
        <div className="receiver-recent-receipts">
          <div className="receiver-section-header">
            <div>
              <h2>Awaiting verification</h2>
              <p>Collected goods need a separate physical receiving check.</p>
            </div>
          </div>
          <div className="receiver-table-container">
            <table>
              <thead>
                <tr>
                  <th>Donation</th>
                  <th>Relief operation</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {queue.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="receiver-empty-state">
                      No donations awaiting verification.
                    </td>
                  </tr>
                ) : queue.map((donation) => (
                  <tr key={donation._id}>
                    <td>{donation._id}</td>
                    <td>
                      {donation.calamity_id?.calamity_name || "Not assigned"}
                      {donation.calamity_id?.city_municipality ? ` · ${donation.calamity_id.city_municipality}` : ""}
                    </td>
                    <td>{donation.items?.length || 0} item types</td>
                    <td><span className="status-badge status-collected">Collected</span></td>
                    <td>
                      <button
                        type="button"
                        className="receiver-action-button"
                        onClick={() => navigate("/receiver/verify", { state: { donationId: donation._id } })}
                      >
                        Verify
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="receiver-recent-receipts">
        <div className="receiver-section-header">
          <h2>Recent confirmed receipts</h2>
        </div>
        <div className="receiver-table-container">
          {receipts.length === 0 ? (
            <p className="receiver-empty-state">No finalized receipts to display yet.</p>
          ) : (
            <table>
              <thead><tr><th>Receipt</th><th>Donation</th><th>Verified by</th><th>Confirmed</th></tr></thead>
              <tbody>
                {receipts.slice(0, 5).map((receipt) => (
                  <tr key={receipt._id}>
                    <td>{receipt._id}</td>
                    <td>{receipt.donation_id?._id || "—"}</td>
                    <td>{receipt.user_id ? `${receipt.user_id.first_name} ${receipt.user_id.last_name}` : "—"}</td>
                    <td>{receipt.transaction_date ? new Date(receipt.transaction_date).toLocaleString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
