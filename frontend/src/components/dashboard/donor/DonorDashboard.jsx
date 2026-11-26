import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../../../services/api.js";

export default function DonorDashboard({ user }) {
  const navigate = useNavigate();

  const [totalDonations, setTotalDonations] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTotalDonations = async () => {
      try {
        const { data } = await api.get("/donations/total");

        setTotalDonations(data.totalDonations);
      } catch (error) {
        console.error(
          "Fetch total donations error:",
          error.response?.data || error.message,
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTotalDonations();
  }, []);
  // Temporary data until connected to the backend
  const donationStats = [
    {
      title: "Total Donation Requests",
      value: loading ? "..." : totalDonations,
      color: "yellow",
    },
    {
      title: "Total Donations",
      value: "UNFINISHED",
      color: "blue",
    },
    {
      title: "Pending",
      value: "UNFINISHED",
      color: "orange",
    },
    {
      title: "Awaiting Pickup",
      value: "UNFINISHED",
      color: "purple",
    },
    {
      title: "Completed",
      value: "UNFINISHED",
      color: "green",
    },
  ];

  const recentDonations = [
    {
      id: 1,
      name: "Food Packs",
      category: "Food",
      date: "Nov 25, 2026",
      status: "Pending",
    },
    {
      id: 2,
      name: "Clothing",
      category: "Clothing",
      date: "Nov 22, 2026",
      status: "Received",
    },
    {
      id: 3,
      name: "Hygiene Kits",
      category: "Hygiene",
      date: "Nov 20, 2026",
      status: "Pickup Requested",
    },
  ];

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
            <h2>My Recent Donations (sample data hardcoded)</h2>
            <p>Track the status of your recent contributions.</p>
          </div>

          <button
            className="text-link-button"
            onClick={() => navigate("/donations")}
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
              </tr>
            </thead>

            <tbody>
              {recentDonations.map((donation) => (
                <tr key={donation.id}>
                  <td>{donation.name}</td>
                  <td>{donation.category}</td>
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
            onClick={() => navigate("/donations")}
          >
            <span className="quick-action-icon">📋</span>
            <span>View Donations</span>
            <small>View your donation records</small>
          </button>

          <button
            className="quick-action-card"
            onClick={() => navigate("/profile")}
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
