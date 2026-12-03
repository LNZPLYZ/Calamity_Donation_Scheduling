import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

export default function AssistanceRequestManagement() {
  const [requests, setRequests] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const [requestsResponse, volunteersResponse] = await Promise.all([
        api.get("/assistance-requests"),
        api.get("/assistance-requests/volunteers"),
      ]);
      setRequests(requestsResponse.data.data || []);
      setVolunteers(volunteersResponse.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load assistance requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function reviewRequest(request, status) {
    if (status === "Rejected" && !window.confirm("Reject this assistance request?")) return;
    try {
      setError("");
      await api.patch(`/assistance-requests/${request._id}/review`, {
        status,
        remarks: remarks[request._id] || "",
        ...(status === "Approved"
          ? { assigned_volunteer_id: assignments[request._id] || "" }
          : {}),
      });
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to review request.");
    }
  }

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Administrator</p>
          <h1>Assistance Requests</h1>
          <p>Review incoming requests and assign approved work to a volunteer.</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {loading ? <p>Loading assistance requests...</p> : requests.length === 0 ? (
        <section className="dashboard-section"><p>No assistance requests found.</p></section>
      ) : (
        <section className="dashboard-section">
          <div className="table-container">
            <table className="donations-table">
              <thead>
                <tr><th>Receiver / Request</th><th>Items</th><th>Status</th><th>Review / Assignment</th></tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request._id}>
                    <td>
                      <strong>{request.receiver_id?.first_name} {request.receiver_id?.last_name}</strong>
                      <p>{request.request_reason}</p>
                      <small>{new Date(request.created_at).toLocaleDateString()}</small>
                    </td>
                    <td>
                      {request.items?.map((item) => (
                        <div key={`${request._id}-${item.item_name}`}>
                          {item.item_name} — {item.quantity} {item.unit}
                        </div>
                      ))}
                    </td>
                    <td>
                      <StatusBadge status={request.request_status} />
                      {request.assigned_volunteer_id && (
                        <p>
                          Assigned: {request.assigned_volunteer_id.first_name}{" "}
                          {request.assigned_volunteer_id.last_name}
                        </p>
                      )}
                    </td>
                    <td>
                      {request.request_status === "Pending" ? (
                        <div className="request-review-controls">
                          <select
                            aria-label={`Assign volunteer for ${request.request_reason}`}
                            value={assignments[request._id] || ""}
                            onChange={(event) => setAssignments((current) => ({
                              ...current,
                              [request._id]: event.target.value,
                            }))}
                          >
                            <option value="">Select volunteer</option>
                            {volunteers.map((volunteer) => (
                              <option key={volunteer._id} value={volunteer._id}>
                                {volunteer.first_name} {volunteer.last_name}
                              </option>
                            ))}
                          </select>
                          <textarea
                            aria-label={`Review remarks for ${request.request_reason}`}
                            placeholder="Review remarks (optional)"
                            rows="2"
                            value={remarks[request._id] || ""}
                            onChange={(event) => setRemarks((current) => ({
                              ...current,
                              [request._id]: event.target.value,
                            }))}
                          />
                          <button
                            className="button"
                            type="button"
                            disabled={!assignments[request._id]}
                            onClick={() => reviewRequest(request, "Approved")}
                          >
                            Approve & Assign
                          </button>
                          <button
                            className="action-button"
                            type="button"
                            onClick={() => reviewRequest(request, "Rejected")}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <div>
                          {request.remarks && <p>Review: {request.remarks}</p>}
                          {request.fulfillment_remarks && <p>Fulfillment: {request.fulfillment_remarks}</p>}
                          {request.fulfilled_at && (
                            <small>Updated {new Date(request.fulfilled_at).toLocaleString()}</small>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
