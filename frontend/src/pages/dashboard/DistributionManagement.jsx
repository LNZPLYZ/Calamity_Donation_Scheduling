import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";

const emptyLine = () => ({
  donation_item_id: "",
  assistance_item_id: "",
  quantity: "",
});

export default function DistributionManagement() {
  const [options, setOptions] = useState({
    collected_donations: [],
    received_donations: [],
    assistance_requests: [],
    volunteers: [],
  });
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({
    donation_id: "",
    assistance_request_id: "",
    volunteer_id: "",
    scheduled_date: "",
    remarks: "",
    items: [emptyLine()],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const [optionsResult, transactionResult] = await Promise.all([
        api.get("/transactions/distribution-options"),
        api.get("/transactions"),
      ]);
      setOptions(optionsResult.data.data);
      setTransactions(transactionResult.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load receiving and distribution data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const selectedDonation = options.received_donations.find(
    (donation) => donation._id === form.donation_id,
  );
  const selectedRequest = options.assistance_requests.find(
    (request) => request._id === form.assistance_request_id,
  );

  function updateLine(index, field, value) {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  async function confirmReceipt(donation) {
    if (!window.confirm(`Confirm that donation ${donation._id} has been received?`)) return;
    try {
      setError("");
      await api.post(`/transactions/donations/${donation._id}/receive`, {});
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to confirm donation receipt.");
    }
  }

  async function createDistribution(event) {
    event.preventDefault();
    try {
      setError("");
      await api.post("/transactions/distributions", {
        ...form,
        scheduled_date: new Date(form.scheduled_date).toISOString(),
        items: form.items.map((item) => ({
          ...item,
          quantity: Number(item.quantity),
        })),
      });
      setForm({
        donation_id: "",
        assistance_request_id: "",
        volunteer_id: "",
        scheduled_date: "",
        remarks: "",
        items: [emptyLine()],
      });
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to schedule distribution.");
    }
  }

  async function cancelDistribution(transaction) {
    if (!window.confirm("Cancel this scheduled distribution?")) return;
    try {
      setError("");
      await api.patch(`/transactions/${transaction._id}/cancel`);
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to cancel distribution.");
    }
  }

  const distributionHistory = transactions.filter((transaction) =>
    ["Receiving", "Distribution"].includes(transaction.transaction_type),
  );

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Administrator</p>
          <h1>Receiving & Distribution</h1>
          <p>Confirm received donations, then allocate stock to approved assistance requests.</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {loading ? <p>Loading inventory and requests...</p> : (
        <>
          <section className="dashboard-section">
            <h2>Confirm Donation Receipt</h2>
            {options.collected_donations.length === 0 ? <p>No collected donations are awaiting receipt.</p> : (
              <div className="pickup-card-list">
                {options.collected_donations.map((donation) => (
                  <article className="pickup-card" key={donation._id}>
                    <div>
                      <h3>{donation.donor_id?.first_name} {donation.donor_id?.last_name} — {donation._id}</h3>
                      <p>{donation.items?.map((item) => `${item.item_name} (${item.quantity} ${item.unit || ""})`).join(", ")}</p>
                    </div>
                    <button className="button" type="button" onClick={() => confirmReceipt(donation)}>
                      Confirm Received
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="dashboard-section">
            <h2>Schedule Item Distribution</h2>
            <form className="distribution-form" onSubmit={createDistribution}>
              <label>
                Received donation
                <select
                  required
                  value={form.donation_id}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      donation_id: event.target.value,
                      items: [emptyLine()],
                    }));
                  }}
                >
                  <option value="">Select received donation</option>
                  {options.received_donations.map((donation) => (
                    <option key={donation._id} value={donation._id}>
                      {donation.donor_id?.first_name} {donation.donor_id?.last_name} — {donation._id}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Approved assistance request
                <select
                  required
                  value={form.assistance_request_id}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    assistance_request_id: event.target.value,
                    items: [emptyLine()],
                  }))}
                >
                  <option value="">Select request</option>
                  {options.assistance_requests.map((request) => (
                    <option key={request._id} value={request._id}>
                      {request.receiver_id?.first_name} {request.receiver_id?.last_name} — {request.request_reason}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Delivery volunteer
                <select
                  required
                  value={form.volunteer_id}
                  onChange={(event) => setForm((current) => ({ ...current, volunteer_id: event.target.value }))}
                >
                  <option value="">Select volunteer</option>
                  {options.volunteers.map((volunteer) => (
                    <option key={volunteer._id} value={volunteer._id}>
                      {volunteer.first_name} {volunteer.last_name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Scheduled delivery
                <input
                  required
                  type="datetime-local"
                  value={form.scheduled_date}
                  onChange={(event) => setForm((current) => ({ ...current, scheduled_date: event.target.value }))}
                />
              </label>

              {form.items.map((line, index) => {
                const donatedItem = selectedDonation?.items?.find((item) => item._id === line.donation_item_id);
                const compatibleRequestItems = selectedRequest?.items?.filter((item) =>
                  item.remaining_quantity > 0 &&
                  (!donatedItem ||
                    (item.category === donatedItem.category &&
                      String(item.unit || "").trim().toLowerCase() ===
                        String(donatedItem.unit || "").trim().toLowerCase())),
                ) || [];
                return (
                  <div className="distribution-line" key={index}>
                    <label>
                      Donated item
                      <select
                        required
                        value={line.donation_item_id}
                        onChange={(event) => updateLine(index, "donation_item_id", event.target.value)}
                      >
                        <option value="">Select item</option>
                        {selectedDonation?.items?.filter((item) => item.available_quantity > 0).map((item) => (
                          <option key={item._id} value={item._id}>
                            {item.item_name} — {item.available_quantity} {item.unit} available
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Requested item
                      <select
                        required
                        value={line.assistance_item_id}
                        onChange={(event) => updateLine(index, "assistance_item_id", event.target.value)}
                      >
                        <option value="">Select request item</option>
                        {compatibleRequestItems.map((item) => (
                          <option key={item._id} value={item._id}>
                            {item.item_name} — {item.remaining_quantity} {item.unit} remaining
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Quantity
                      <input
                        required
                        type="number"
                        min="0.000001"
                        step="any"
                        value={line.quantity}
                        onChange={(event) => updateLine(index, "quantity", event.target.value)}
                      />
                    </label>
                    {form.items.length > 1 && (
                      <button
                        className="action-button"
                        type="button"
                        onClick={() => setForm((current) => ({
                          ...current,
                          items: current.items.filter((_, itemIndex) => itemIndex !== index),
                        }))}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}

              <button
                className="action-button edit-button"
                type="button"
                onClick={() => setForm((current) => ({ ...current, items: [...current.items, emptyLine()] }))}
              >
                Add another allocation
              </button>
              <label>
                Delivery note
                <textarea
                  rows="2"
                  value={form.remarks}
                  onChange={(event) => setForm((current) => ({ ...current, remarks: event.target.value }))}
                />
              </label>
              <button className="button" type="submit">Schedule Distribution</button>
            </form>
          </section>

          <section className="dashboard-section">
            <h2>Receiving & Distribution History</h2>
            <div className="table-container">
              <table className="donations-table">
                <thead>
                  <tr><th>Type</th><th>Donation</th><th>Request / Receiver</th><th>Items / Date</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {distributionHistory.length === 0 ? (
                    <tr><td colSpan="6" className="empty-state">No receiving or distribution records yet.</td></tr>
                  ) : distributionHistory.map((transaction) => (
                    <tr key={transaction._id}>
                      <td>{transaction.transaction_type}</td>
                      <td>{transaction.donation_id?._id}</td>
                      <td>
                        {transaction.assistance_request_id?.request_reason || "—"}
                        {transaction.assistance_request_id?.receiver_id && (
                          <div>
                            {transaction.assistance_request_id.receiver_id.first_name}{" "}
                            {transaction.assistance_request_id.receiver_id.last_name}
                          </div>
                        )}
                      </td>
                      <td>
                        {transaction.items?.map((item) => (
                          <div key={`${transaction._id}-${item.assistance_item_id}`}>
                            {item.item_name}: {item.quantity} {item.unit}
                          </div>
                        ))}
                        {transaction.scheduled_date && new Date(transaction.scheduled_date).toLocaleString()}
                      </td>
                      <td><StatusBadge status={transaction.transaction_status} /></td>
                      <td>
                        {transaction.transaction_type === "Distribution" &&
                          transaction.transaction_status === "Scheduled" && (
                            <button className="action-button" type="button" onClick={() => cancelDistribution(transaction)}>
                              Cancel
                            </button>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
