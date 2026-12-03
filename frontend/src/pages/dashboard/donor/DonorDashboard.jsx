import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../../../services/api.js";

export default function DonorDashboard({ user }) {
  const navigate = useNavigate();

  const [totalDonations, setTotalDonations] = useState(0);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDonations = async () => {
      try {
        const totalResponse = await api.get("/donations/total");
        setTotalDonations(totalResponse.data.totalDonations);

        const donationsResponse = await api.get("/donations/mine");
        setDonations(donationsResponse.data.data);
      } catch (error) {
        console.error(
          "Fetch donations error:",
          error.response?.data || error.message,
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDonations();
  }, []);
  // Temporary data until connected to the backend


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
    value: loading ? "..." : totalDonations,
    color: "blue",
  },
  {
    title: "Pending",
    value: loading ? "..." : pendingDonations,
    color: "yellow",
  },
  {
    title: "Pickup Requested",
    value: loading ? "..." : pickupRequestedDonations,
    color: "orange",
  },
  {
    title: "Received",
    value: loading ? "..." : receivedDonations,
    color: "green",
  },
];
  const recentDonations = donations.slice(0, 5).map((donation) => {
    const items = donation.items || [];

    return {
      id: donation._id,
      items: items,
      date: donation.donation_date
        ? new Date(donation.donation_date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "N/A",
      status: donation.donation_status || "Pending",
    };
  });

  const handleDeleteDonation = async (donationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this donation?",
    );

    if (!confirmed) return;

    try {
      await api.delete(`/donations/${donationId}`);

      // Remove the deleted donation from the dashboard
      setDonations((prev) =>
        prev.filter((donation) => donation._id !== donationId),
      );

      setTotalDonations((prev) => prev - 1);
    } catch (error) {
      console.error(
        "Delete donation error:",
        error.response?.data || error.message,
      );

      alert(error.response?.data?.message || "Failed to delete donation.");
    }
  };

  return (
    <div className="donor-dashboard">
      {/* Dashboard Header */}
      <section className="dashboard-header">
        <div>
          <p className="eyebrow">Donor Portal</p>
          <h1>Donor Dashboard</h1>
          <p className="dashboard-subtitle">
            Welcome back, {user?.first_name || "Donor"}! Track and manage your
            donations.
          </p>
        </div>

        <button
          className="button"
          onClick={() => navigate("/donations/create")}
        >
          + Create Donation
        </button>
      </section>

      {/* Donation Summary */}
      <section className="donation-stats">
        {donationStats.map((stat) => (
          <article key={stat.title} className={`stat-card stat-${stat.color}`}>
            <p className="stat-title">{stat.title}</p>
            <h2 className="stat-value">{stat.value}</h2>
          </article>
        ))}
      </section>

      {/* Recent Donations */}
      <section className="dashboard-section">
        <div className="section-header">
          <div>
            <h2>My Recent Donations</h2>
            <p>Track the status of your recent contributions.</p>
          </div>

          <button
            className="text-link-button"
            onClick={() => navigate("/donations/mine")}
          >
            View All
          </button>
        </div>

        <div className="donation-table-wrapper">
          <table className="donation-table">
            <thead>
              <tr>
                <th>Donation</th>
                <th>Category</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {recentDonations.map((donation) => (
                <tr key={donation.id}>
                  <td>
                    <div className="donation-item-list">
                      {donation.items.length > 0
                        ? donation.items.map((item, index) => (
                            <div key={item._id || index}>{item.item_name}</div>
                          ))
                        : "No items"}
                    </div>
                  </td>

                  <td>
                    <div className="donation-item-list">
                      {donation.items.length > 0
                        ? donation.items.map((item, index) => (
                            <div key={item._id || index}>{item.category}</div>
                          ))
                        : "Uncategorized"}
                    </div>
                  </td>
                  <td>{donation.date}</td>
                  <td>
                    <span
                      className={`status-badge status-${donation.status
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {donation.status}
                    </span>
                  </td>
                  <td>
                    {donation.status === "Pending" ? (
                      <button
                        type="button"
                        className="donation-delete-button"
                        onClick={() => handleDeleteDonation(donation.id)}
                      >
                        Delete
                      </button>
                    ) : (
                      <span>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="dashboard-section">
        <h2>Quick Actions</h2>

        <div className="quick-actions">
          <button
            className="quick-action-card"
            onClick={() => navigate("/donations/create")}
          >
            <span className="quick-action-icon">＋</span>
            <span>Create a Donation</span>
            <small>Submit a new donation</small>
          </button>

          <button
            className="quick-action-card"
            onClick={() => navigate("/donations/mine")}
          >
            <span className="quick-action-icon">📋</span>
            <span>View Donations</span>
            <small>View your donation records</small>
          </button>

          <button
            className="quick-action-card"
            onClick={() => navigate("/dashboard")}
          >
            <span className="quick-action-icon">👤</span>
            <span>My Profile</span>
            <small>Manage your account</small>
          </button>
        </div>
      </section>
    </div>
  );
}
