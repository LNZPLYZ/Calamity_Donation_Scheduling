import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StatusBadge from "../../../components/common/StatusBadge.jsx";
import SearchBar from "../../../components/common/SearchBar.jsx";
import StatusFilter from "../../../components/common/StatusFilter.jsx";
import LoadingIndicator from "../../../components/common/LoadingIndicator.jsx";
import ErrorMessage from "../../../components/common/ErrorMessage.jsx";
import api from "../../../services/api.js";

export default function MyRequests() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

const navigate = useNavigate();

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

  const receivedRequests = requests.filter(
    (request) => request.request_status === "Fulfilled",
  ).length;

  const filteredRequests = requests.filter((request) => {
    const matchesSearch = (request.request_reason || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || request.request_status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="receiver-requests-page">
      <div className="receiver-requests-header">
        <h1>My Requests</h1>
        <p>View and track your assistance requests.</p>
      </div>

      {/* Summary Cards */}
      <div className="receiver-requests-stats">
        <div className="receiver-request-stat-card">
          <h3>Total Requests</h3>
          <h2>{totalRequests}</h2>
        </div>

        <div className="receiver-request-stat-card">
          <h3>Pending</h3>
          <h2>{pendingRequests}</h2>
        </div>

        <div className="receiver-request-stat-card">
          <h3>Approved</h3>
          <h2>{approvedRequests}</h2>
        </div>

        <div className="receiver-request-stat-card">
          <h3>Received</h3>
          <h2>{receivedRequests}</h2>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="receiver-requests-toolbar">
        <div className="receiver-search">
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search requests..."
          />
        </div>

        <StatusFilter
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "all", label: "All Statuses" },
            { value: "Pending", label: "Pending" },
            { value: "Approved", label: "Approved" },
            { value: "Rejected", label: "Rejected" },
            { value: "Partially Fulfilled", label: "Partially Fulfilled" },
            { value: "Fulfilled", label: "Fulfilled" },
            { value: "Cancelled", label: "Cancelled" },
          ]}
        />
      </div>

      {/* Requests Table */}
      <div className="receiver-requests-table-container">
        {loading && <LoadingIndicator />}

        <ErrorMessage message={errorMessage} />
        <table className="receiver-requests-table">
          <thead>
            <tr>
              <th>Request</th>
              <th>Items</th>
              <th>Date Requested</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="receiver-empty-state">
                  Loading requests...
                </td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan="5" className="receiver-empty-state">
                  No assistance requests found.
                </td>
              </tr>
            ) : (
              filteredRequests.map((request) => (
                <tr key={request._id}>
                  <td>{request.request_reason}</td>
                  <td>{request.items?.length || 0}</td>
                  <td>{new Date(request.created_at).toLocaleDateString()}</td>
                  <td>
                    <StatusBadge status={request.request_status} />
                  </td>
                  <td>
                    <button
                      className="receiver-request-view-btn"
                  
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
