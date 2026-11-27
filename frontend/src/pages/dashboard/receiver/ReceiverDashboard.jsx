import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StatusBadge from "../../../components/common/StatusBadge.jsx";
import LoadingIndicator from "../../../components/common/LoadingIndicator.jsx";
import ErrorMessage from "../../../components/common/ErrorMessage.jsx";
import api from "../../../services/api.js";
import "./ReceiverDashboard.css";

export default function ReceiverDashboard() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const fetchMyRequests = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const response = await api.get("/assistance-requests/mine");

        setRequests(response.data.data || []);
      } catch (error) {
        setErrorMessage(
          error.response?.data?.message ||
            "Failed to load your assistance requests.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMyRequests();
  }, []);

  const totalRequests = requests.length;

  const pendingRequests = requests.filter(
    (request) => request.request_status === "Pending",
  ).length;

  const approvedRequests = requests.filter(
    (request) => request.request_status === "Approved",
  ).length;

  const fulfilledRequests = requests.filter(
    (request) => request.request_status === "Fulfilled",
  ).length;

  return (
    <div className="receiver-dashboard">
      <div className="receiver-dashboard-header">
  <div>
    <h1>Receiver Dashboard</h1>
    <p>Manage your assistance requests and monitor their status.</p>
  </div>

  <button
    className="receiver-request-view-btn"
    onClick={() => navigate("/receiver/request")}
  >
    + Create Request
  </button>
</div>
      {/* Summary Cards */}
      <div className="receiver-stats">
        <div className="receiver-stat-card">
          <h3>Total Requests</h3>
          <h2>{totalRequests}</h2>
        </div>

        <div className="receiver-stat-card">
          <h3>Pending</h3>
          <h2>{pendingRequests}</h2>
        </div>

        <div className="receiver-stat-card">
          <h3>Approved</h3>
          <h2>{approvedRequests}</h2>
        </div>

        <div className="receiver-stat-card">
          <h3>Received</h3>
          <h2>{fulfilledRequests}</h2>
        </div>
      </div>

      {/* Recent Assistance Requests */}
      <div className="receiver-recent-requests">
        <div className="receiver-section-header">
          <h2>Recent Assistance Requests</h2>
          <button
            className="receiver-request-view-btn"
            onClick={() => navigate("/receiver/my-requests")}
          >
            View All
          </button>
        </div>

        {loading && <LoadingIndicator />}

        <ErrorMessage message={errorMessage} />
        <div className="receiver-table-container">
          <table>
            <thead>
              <tr>
                <th>Request</th>
                <th>Quantity</th>
                <th>Date Requested</th>
                <th>Status</th>
                {/*  <th>Action</th> */}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="receiver-empty-state">
                    Loading requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan="4" className="receiver-empty-state">
                    No assistance requests yet.
                  </td>
                </tr>
              ) : (
                requests.slice(0, 5).map((request) => (
                  <tr key={request._id}>
                    <td>{request.request_reason}</td>
                    <td>{request.items?.length || 0}</td>
                    <td>{new Date(request.created_at).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={request.request_status} />
                    </td>
                    {/*
                    <td>
                 
                      <button
                        className="receiver-request-view-btn"
                        onClick={() => navigate("/receiver/my-requests")}
                      >
                        View
                      </button>
                 

                    </td>
                           */}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="receiver-quick-actions">
        <div className="receiver-section-header">
          <h2>Quick Actions</h2>
        </div>

        <div className="receiver-actions-grid">
          <button
            className="receiver-action-card"
            onClick={() => navigate("/receiver/request")}
          >
            <span className="receiver-action-icon">+</span>
            <span>Request Assistance</span>
          </button>

          <button
            className="receiver-action-card"
            onClick={() => navigate("/receiver/my-requests")}
          >
            My Requests
          </button>

          <button className="receiver-action-card">
            <span className="receiver-action-icon">📦</span>
            <span>Available Assistance</span>
          </button>
        </div>
      </div>
    </div>
  );
}
