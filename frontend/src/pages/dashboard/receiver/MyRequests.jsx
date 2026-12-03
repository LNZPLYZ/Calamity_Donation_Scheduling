import { useEffect, useState } from "react";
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
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const fetchMyRequests = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const [response, distributionResponse] = await Promise.all([
          api.get("/assistance-requests/mine"),
          api.get("/transactions/my-distributions"),
        ]);

        setRequests(response.data.data || []);
        setDistributions(distributionResponse.data.data || []);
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
              <th>Deliveries</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="receiver-empty-state">
                  Loading requests...
                </td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan="6" className="receiver-empty-state">
                  No assistance requests found.
                </td>
              </tr>
            ) : (
              filteredRequests.map((request) => (
                <tr key={request._id}>
                  <td>{request.request_reason}</td>
                  <td>
                    {request.items?.map((item) => (
                      <div key={item._id || item.item_name}>
                        {item.item_name}: {item.fulfilled_quantity || 0}/{item.quantity} {item.unit}
                      </div>
                    ))}
                  </td>
                  <td>{new Date(request.created_at).toLocaleDateString()}</td>
                  <td>
                    <StatusBadge status={request.request_status} />
                  </td>
                  <td>
                    {distributions
                      .filter((distribution) => distribution.assistance_request_id === request._id)
                      .map((distribution) => (
                        <div key={distribution._id}>
                          <StatusBadge status={distribution.transaction_status} />
                          {distribution.scheduled_date && (
                            <small>{new Date(distribution.scheduled_date).toLocaleString()}</small>
                          )}
                          {distribution.user_id && (
                            <small>
                              Volunteer: {distribution.user_id.first_name}{" "}
                              {distribution.user_id.last_name}
                            </small>
                          )}
                          {distribution.items?.map((item) => (
                            <div key={`${distribution._id}-${item.assistance_item_id}`}>
                              {item.item_name}: {item.quantity} {item.unit}
                            </div>
                          ))}
                          {distribution.remarks && <small>{distribution.remarks}</small>}
                        </div>
                      ))}
                    {distributions.every((distribution) => distribution.assistance_request_id !== request._id) && "No deliveries scheduled"}
                  </td>
                  <td>
                    {request.remarks && <div>Review: {request.remarks}</div>}
                    {request.fulfillment_remarks && (
                      <div>Fulfillment: {request.fulfillment_remarks}</div>
                    )}
                    {request.assigned_volunteer_id && (
                      <small>
                        Volunteer: {request.assigned_volunteer_id.first_name}{" "}
                        {request.assigned_volunteer_id.last_name}
                      </small>
                    )}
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
