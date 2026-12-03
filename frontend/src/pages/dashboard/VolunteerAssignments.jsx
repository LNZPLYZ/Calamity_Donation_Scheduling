import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

export default function VolunteerAssignments() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadRequests() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/assistance-requests");
      setRequests(data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load assigned requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  const activeRequests = requests.filter((request) =>
    ["Approved", "Partially Fulfilled"].includes(request.request_status),
  );

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Volunteer</p>
          <h1>My Assigned Requests</h1>
          <p>Review approved requests assigned to you. Delivery progress is recorded against scheduled distributions.</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {loading ? <p>Loading assignments...</p> : activeRequests.length === 0 ? (
        <section className="dashboard-section"><p>You have no requests awaiting fulfillment.</p></section>
      ) : (
        <div className="volunteer-assignment-list">
          {activeRequests.map((request) => (
            <article className="dashboard-section" key={request._id}>
              <div className="section-header">
                <div>
                  <h2>{request.request_reason}</h2>
                  <p>
                    Receiver: {request.receiver_id?.first_name} {request.receiver_id?.last_name}
                  </p>
                </div>
                <StatusBadge status={request.request_status} />
              </div>
              <ul>
                {request.items?.map((item) => (
                  <li key={`${request._id}-${item.item_name}`}>
                    {item.item_name} — {item.quantity} {item.unit}
                  </li>
                ))}
              </ul>
              {request.remarks && <p>Administrator note: {request.remarks}</p>}
              <button
                className="button"
                type="button"
                onClick={() => navigate("/volunteer/distributions")}
              >
                View Scheduled Deliveries
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
