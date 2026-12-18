import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import StatusBadge from "../../../components/common/StatusBadge.jsx";
import SearchableSelect from "../../../components/common/SearchableSelect.jsx";
import api from "../../../services/api.js";
import { useAuth } from "../../../context/AuthContext.jsx";

export default function MyDonations({ adminAll = false }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdministrator = user?.role === "Administrator";

  const [selectedDonation, setSelectedDonation] = useState(null);
  const [donations, setDonations] = useState([]);
  const [pickupTransactions, setPickupTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const handleEditDonation = (donation) => {
    navigate(
      isAdministrator
        ? `/admin/donations/${donation._id}/edit`
        : `/donations/${donation._id}/edit`,
    );
  };

  // Fetch the logged-in donor's donations
  useEffect(() => {
    const fetchDonations = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          adminAll ? "/donations" : "/donations/mine",
        );
        setDonations(response.data.data || []);

        const pickupResponse = await api.get(
          adminAll ? "/transactions" : "/transactions/mine",
        );
        setPickupTransactions(pickupResponse.data.data || []);
      } catch (err) {
        console.error("Failed to fetch donations:", err);

        setError(err.response?.data?.message || "Failed to load donations.");
      } finally {
        setLoading(false);
      }
    };

    fetchDonations();
  }, []);

  async function handleDeleteDonation(donation) {
    if (!window.confirm("Delete this pending donation? This cannot be undone.")) {
      return;
    }

    try {
      setError("");
      await api.delete(`/donations/${donation._id}`);
      setDonations((current) =>
        current.filter((item) => item._id !== donation._id),
      );
      setSelectedDonation((current) =>
        current?._id === donation._id ? null : current,
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Failed to delete donation.",
      );
    }
  }

  // Calculate donation statistics
  const totalDonations = donations.length;

  const pendingDonations = donations.filter(
    (donation) => donation.donation_status === "Pending",
  ).length;

  const pickupRequestedDonations = donations.filter(
    (donation) => donation.donation_status === "Pickup Requested",
  ).length;

  const receivedDonations = donations.filter(
    (donation) => donation.donation_status === "Received",
  ).length;

  const donationStats = [
    {
      title: "Total Donations",
      value: totalDonations,
      color: "blue",
    },
    {
      title: "Pending",
      value: pendingDonations,
      color: "yellow",
    },
    {
      title: "Pickup Requested",
      value: pickupRequestedDonations,
      color: "orange",
    },
    {
      title: "Received",
      value: receivedDonations,
      color: "green",
    },
  ];

  // Filter donations by search and status
  const filteredDonations = donations.filter((donation) => {
    const itemNames =
      donation.items?.map((item) => item.item_name).join(", ") || "";

    const categories =
      [...new Set(donation.items?.map((item) => item.category))].join(", ") ||
      "";

    const searchText = `${itemNames} ${categories}`.toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || donation.donation_status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Format date
  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <main className="page-container">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1>{adminAll ? "All Donations" : "My Donations"}</h1>
          <p>
            {adminAll
              ? "Review and manage donation records across the system."
              : "Manage, monitor, and track your submitted donations."}
          </p>
        </div>
      </div>

      {/* Donation Summary */}
      <section className="donation-summary">
        {donationStats.map((stat) => (
          <div className={`stat-card stat-${stat.color}`} key={stat.title}>
            <h3>{stat.title}</h3>
            <p>{loading ? "..." : stat.value}</p>
          </div>
        ))}
      </section>

      {/* Donation List */}
      <section className="dashboard-section">
        <div className="section-header">
          <div>
            <h2>Donation Records</h2>
            <p>
              {adminAll
                ? "Review and manage donation records across the system."
                : "View and manage all your donation submissions."}
            </p>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="donation-toolbar">
          <input
            type="text"
            placeholder="Search donations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <SearchableSelect
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: "All", label: "All Statuses" },
              { value: "Pending", label: "Pending" },
              { value: "Pickup Requested", label: "Pickup Requested" },
              { value: "Collected", label: "Collected" },
              { value: "Received", label: "Received" },
              { value: "Cancelled", label: "Cancelled" },
            ]}
            clearValue="All"
            placeholder="All Statuses"
          />
        </div>

        {/* Donations Table */}
        <div className="table-container">
          <table className="donations-table">
            <thead>
              <tr>
                {adminAll && <th>Donor</th>}
                <th>Donation</th>
                <th>Category</th>
                <th>Date</th>
                <th>Status</th>
                <th>Pickup</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={adminAll ? "7" : "6"} className="empty-state">
                    Loading donations...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={adminAll ? "7" : "6"} className="empty-state">
                    {error}
                  </td>
                </tr>
              ) : filteredDonations.length === 0 ? (
                <tr>
                  <td colSpan={adminAll ? "7" : "6"} className="empty-state">
                    No donations found.
                  </td>
                </tr>
              ) : (
                filteredDonations.map((donation) => {
                  const pickup = pickupTransactions.find(
                    (transaction) =>
                      transaction.transaction_type === "Pickup" &&
                      (transaction.donation_id?._id || transaction.donation_id) === donation._id,
                  );
                  const itemNames =
                    donation.items?.map((item) => item.item_name).join(", ") ||
                    "No items";

                  const categories =
                    [
                      ...new Set(donation.items?.map((item) => item.category)),
                    ].join(", ") || "Uncategorized";

                  return (
                    <tr key={donation._id}>
                      {adminAll && (
                        <td>
                          {donation.donor_id?.first_name} {donation.donor_id?.last_name}
                        </td>
                      )}
                      <td>
                        <div className="donation-item-list">
                          {donation.items.length > 0
                            ? donation.items.map((item, index) => (
                                <div key={item._id || index}>
                                  {item.item_name}
                                </div>
                              ))
                            : "No items"}
                        </div>
                      </td>
                      <td>
                        <div className="donation-item-list">
                          {donation.items.length > 0
                            ? donation.items.map((item, index) => (
                                <div key={item._id || index}>
                                  {item.category}
                                </div>
                              ))
                            : "Uncategorized"}
                        </div>
                      </td>
                      <td>{formatDate(donation.created_at)}</td>
                      <td>
                        <span
                          className={`status-badge status-${(
                            donation.donation_status || "Pending"
                          )
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {donation.donation_status || "Pending"}
                        </span>
                      </td>
                      <td>
                        {pickup ? (
                          <>
                            <StatusBadge status={pickup.transaction_status} />
                            {pickup.scheduled_date && (
                              <div>{formatDate(pickup.scheduled_date)}</div>
                            )}
                          </>
                        ) : "Not scheduled"}
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="action-button view-button"
                            onClick={() => setSelectedDonation(donation)}
                          >
                            View
                          </button>

                          {donation.donation_status === "Pending" && (
                            <>
                              <button
                                className="action-button edit-button"
                                onClick={() => handleEditDonation(donation)}
                              >
                                Edit
                              </button>
                              <button
                                className="action-button"
                                onClick={() => handleDeleteDonation(donation)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      {/* Donation Details Modal */}
      {selectedDonation && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedDonation(null)}
        >
          <div className="donation-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Donation Details</h2>
                <p>Complete information about your donation.</p>
              </div>

              <button
                className="modal-close-button"
                onClick={() => setSelectedDonation(null)}
              >
                &times;
              </button>
            </div>

            <div className="modal-body">
              {/* Donation Information */}
              <div className="detail-group">
                <h3>Donation Information</h3>

                <div className="detail-row">
                  <span>Donation ID</span>
                  <strong>{selectedDonation._id}</strong>
                </div>

                <div className="detail-row">
                  <span>Date Submitted</span>
                  <strong>{formatDate(selectedDonation.created_at)}</strong>
                </div>

                <div className="detail-row">
                  <span>Status</span>
                  <strong>
                    {selectedDonation.donation_status || "Pending"}
                  </strong>
                </div>
                {pickupTransactions
                  .filter(
                    (transaction) =>
                      (transaction.donation_id?._id || transaction.donation_id) ===
                      selectedDonation._id,
                  )
                  .map((transaction) => (
                    <div className="detail-row" key={transaction._id}>
                      <span>Pickup schedule</span>
                      <strong>
                        {transaction.transaction_status}
                        {transaction.scheduled_date
                          ? ` — ${new Date(transaction.scheduled_date).toLocaleString()}`
                          : ""}
                        {transaction.user_id
                          ? ` — Volunteer: ${transaction.user_id.first_name} ${transaction.user_id.last_name}`
                          : ""}
                      </strong>
                    </div>
                  ))}
              </div>

              {/* Donated Items */}
              <div className="detail-group">
                <h3>Donated Items</h3>

                {selectedDonation.items?.length > 0 ? (
                  <div className="modal-items-list">
                    {selectedDonation.items.map((item, index) => (
                      <div className="modal-item" key={item._id || index}>
                        <div>
                          <strong>{item.item_name}</strong>
                          <p>{item.category}</p>
                        </div>

                        <span className="item-quantity">
                          Qty: {item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No donated items recorded.</p>
                )}
              </div>

              {/* Pickup Information */}
              <div className="detail-group">
                <h3>Pickup Information</h3>

                <div className="detail-row">
                  <span>Pickup Address</span>
                  <strong>
                    {[
                      selectedDonation.pickup_house_number,
                      selectedDonation.pickup_street,
                      selectedDonation.pickup_barangay,
                      selectedDonation.pickup_city_municipality,
                      selectedDonation.pickup_province,
                      selectedDonation.pickup_postal_code,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Not provided"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="action-button view-button"
                onClick={() => setSelectedDonation(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
