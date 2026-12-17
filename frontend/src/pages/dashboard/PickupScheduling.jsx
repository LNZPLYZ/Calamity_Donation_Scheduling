import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

function toLocalDateTime(value) {
  const date = new Date(value);
  // datetime-local expects wall-clock time without a timezone suffix.
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function PickupScheduling() {
  const [donations, setDonations] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [forms, setForms] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pickupTransactions = transactions.filter(
    (transaction) => transaction.transaction_type === "Pickup",
  );

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const [donationsResult, volunteersResult, transactionsResult] =
        await Promise.all([
          api.get("/transactions/eligible-donations"),
          api.get("/transactions/volunteers"),
          api.get("/transactions"),
        ]);
      setDonations(donationsResult.data.data || []);
      setVolunteers(volunteersResult.data.data || []);
      setTransactions(transactionsResult.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load pickup scheduling data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateForm(donationId, field, value) {
    setForms((current) => ({
      ...current,
      [donationId]: { ...current[donationId], [field]: value },
    }));
  }

  async function schedulePickup(donationId) {
    const form = forms[donationId] || {};
    if (!form.volunteer_id || !form.scheduled_date) {
      setError("Select a volunteer and pickup date/time.");
      return;
    }
    try {
      setError("");
      await api.post("/transactions/pickups", {
        donation_id: donationId,
        volunteer_id: form.volunteer_id,
        scheduled_date: new Date(form.scheduled_date).toISOString(),
        remarks: form.remarks || "",
      });
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to schedule pickup.");
    }
  }

  async function saveSchedule(transaction) {
    const form = forms[transaction._id] || {};
    if (!form.volunteer_id || !form.scheduled_date) {
      setError("Select a volunteer and pickup date/time.");
      return;
    }
    try {
      setError("");
      await api.patch(`/transactions/${transaction._id}/schedule`, {
        volunteer_id: form.volunteer_id,
        scheduled_date: new Date(form.scheduled_date).toISOString(),
        remarks: form.remarks || "",
      });
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to update pickup schedule.");
    }
  }

  async function cancelPickup(transaction) {
    if (!window.confirm("Cancel this scheduled pickup? The donation will return to Pending.")) return;
    try {
      setError("");
      await api.patch(`/transactions/${transaction._id}/cancel`);
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to cancel pickup.");
    }
  }

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Administrator</p>
          <h1>Donation Pickup Scheduling</h1>
          <p>Assign a volunteer and schedule collection from the donor's pickup address.</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {loading ? <p>Loading pickup data...</p> : (
        <>
          <section className="dashboard-section">
            <h2>Donations Awaiting Pickup</h2>
            {donations.length === 0 ? <p>No pending donations are waiting to be scheduled.</p> : (
              <div className="pickup-card-list">
                {donations.map((donation) => {
                  const form = forms[donation._id] || {};
                  return (
                    <article className="pickup-card" key={donation._id}>
                      <div>
                        <h3>{donation.donor_id?.first_name} {donation.donor_id?.last_name}</h3>
                        <p>{donation.items?.map((item) => `${item.item_name} (${item.quantity} ${item.unit || ""})`).join(", ")}</p>
                        <p>
                          {[donation.pickup_house_number, donation.pickup_street, donation.pickup_barangay,
                            donation.pickup_city_municipality, donation.pickup_province, donation.pickup_postal_code]
                            .filter(Boolean).join(", ") || "No pickup address provided"}
                        </p>
                      </div>
                      <div className="pickup-schedule-controls">
                        <label>
                          Volunteer
                          <select
                            value={form.volunteer_id || ""}
                            onChange={(event) => updateForm(donation._id, "volunteer_id", event.target.value)}
                          >
                            <option value="">Select volunteer</option>
                            {volunteers.map((volunteer) => (
                              <option key={volunteer._id} value={volunteer._id}>
                                {volunteer.first_name} {volunteer.last_name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Pickup date and time
                          <input
                            type="datetime-local"
                            value={form.scheduled_date || ""}
                            onChange={(event) => updateForm(donation._id, "scheduled_date", event.target.value)}
                          />
                        </label>
                        <label>
                          Note
                          <input
                            value={form.remarks || ""}
                            onChange={(event) => updateForm(donation._id, "remarks", event.target.value)}
                          />
                        </label>
                        <button className="button" type="button" onClick={() => schedulePickup(donation._id)}>
                          Schedule Pickup
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="dashboard-section">
            <h2>Pickup Schedule & History</h2>
            <div className="table-container">
              <table className="donations-table">
                <thead>
                  <tr><th>Donor</th><th>Pickup</th><th>Volunteer</th><th>Status</th><th>Schedule / Actions</th></tr>
                </thead>
                <tbody>
                  {pickupTransactions.length === 0 ? (
                    <tr><td colSpan="5" className="empty-state">No pickup transactions yet.</td></tr>
                  ) : pickupTransactions.map((transaction) => {
                    const donation = transaction.donation_id;
                    const form = forms[transaction._id] || {};
                    return (
                      <tr key={transaction._id}>
                        <td>{donation?.donor_id?.first_name} {donation?.donor_id?.last_name}</td>
                        <td>{transaction.scheduled_date ? new Date(transaction.scheduled_date).toLocaleString() : "Not scheduled"}</td>
                        <td>{transaction.user_id?.first_name} {transaction.user_id?.last_name}</td>
                        <td><StatusBadge status={transaction.transaction_status} /></td>
                        <td>
                          {transaction.transaction_status === "Scheduled" ? (
                            <div className="pickup-schedule-controls">
                              <select
                                aria-label="Reassign volunteer"
                                value={form.volunteer_id || transaction.user_id?._id || ""}
                                onChange={(event) => updateForm(transaction._id, "volunteer_id", event.target.value)}
                              >
                                {volunteers.map((volunteer) => (
                                  <option key={volunteer._id} value={volunteer._id}>
                                    {volunteer.first_name} {volunteer.last_name}
                                  </option>
                                ))}
                              </select>
                              <input
                                aria-label="Rescheduled pickup date and time"
                                type="datetime-local"
                                value={form.scheduled_date || toLocalDateTime(transaction.scheduled_date)}
                                onChange={(event) => updateForm(transaction._id, "scheduled_date", event.target.value)}
                              />
                              <input
                                aria-label="Pickup remarks"
                                placeholder="Pickup note"
                                value={form.remarks ?? transaction.remarks ?? ""}
                                onChange={(event) => updateForm(transaction._id, "remarks", event.target.value)}
                              />
                              <button className="action-button edit-button" type="button" onClick={() => saveSchedule(transaction)}>
                                Save
                              </button>
                              <button className="action-button" type="button" onClick={() => cancelPickup(transaction)}>
                                Cancel Pickup
                              </button>
                            </div>
                          ) : transaction.remarks || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
