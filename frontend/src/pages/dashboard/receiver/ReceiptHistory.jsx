import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LoadingIndicator from "../../../components/common/LoadingIndicator.jsx";
import ErrorMessage from "../../../components/common/ErrorMessage.jsx";
import api from "../../../services/api.js";

export default function ReceiptHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/transactions/receipts");
        setReceipts(data.data || []);
      } catch (error) {
        setErrorMessage(error.response?.data?.message || "Failed to load receipt history.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selected = id ? receipts.find((receipt) => receipt._id === id) : null;

  if (selected) {
    const donation = selected.donation_id;
    return (
      <div className="receiver-dashboard">
        <div className="receiver-dashboard-header">
          <div>
            <p className="eyebrow">Receipt history / Details</p>
            <h1>{selected._id}</h1>
            <p>Final receipt · Donation {donation?._id || "—"}</p>
          </div>
          <button type="button" className="receiver-action-button" onClick={() => navigate("/receiver/receipts")}>
            ← Receipt history
          </button>
        </div>
        <ErrorMessage message={errorMessage} />
        {loading ? <LoadingIndicator /> : (
          <section className="receiver-panel">
            <h2>Verified quantities</h2>
            <div className="receiver-verification-table">
              <div className="receiver-verification-head">
                <span>Item</span><span>Unit</span><span>Received</span>
              </div>
              {(selected.items || []).map((item) => (
                <div className="receiver-verification-row" key={item.donation_item_id || item._id}>
                  <strong>{item.item_name}</strong>
                  <span>{item.unit}</span>
                  <span>{item.quantity}</span>
                </div>
              ))}
            </div>
            {selected.remarks && <p>{selected.remarks}</p>}
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="receiver-dashboard">
      <div className="receiver-dashboard-header">
        <div>
          <p className="eyebrow">Receipt history</p>
          <h1>Confirmed receiving records</h1>
          <p>Review finalized receipt quantities and discrepancies.</p>
        </div>
      </div>
      <ErrorMessage message={errorMessage} />
      {loading ? <LoadingIndicator /> : (
        <div className="receiver-recent-receipts">
          <div className="receiver-table-container">
            <table>
              <thead>
                <tr><th>Receipt</th><th>Donation</th><th>Relief operation</th><th>Verified by</th><th>Action</th></tr>
              </thead>
              <tbody>
                {receipts.length === 0 ? (
                  <tr><td colSpan="5" className="receiver-empty-state">No finalized receipts to display yet.</td></tr>
                ) : receipts.map((receipt) => (
                  <tr key={receipt._id}>
                    <td>{receipt._id}</td>
                    <td>{receipt.donation_id?._id || "—"}</td>
                    <td>{receipt.donation_id?.calamity_id?.calamity_name || "Not assigned"}</td>
                    <td>{receipt.user_id ? `${receipt.user_id.first_name} ${receipt.user_id.last_name}` : "—"}</td>
                    <td>
                      <button type="button" className="receiver-action-button" onClick={() => navigate(`/receiver/receipts/${receipt._id}`)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
