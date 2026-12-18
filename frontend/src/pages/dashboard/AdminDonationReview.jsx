import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import SearchableSelect from "../../components/common/SearchableSelect.jsx";

export default function AdminDonationReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [donation, setDonation] = useState(null);
  const [volunteers, setVolunteers] = useState([]);
  const [form, setForm] = useState({ scheduled_date: "", volunteer_id: "", remarks: "" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [donationResult, volunteerResult] = await Promise.all([
          api.get(`/donations/${id}`),
          api.get("/transactions/volunteers"),
        ]);
        setDonation(donationResult.data.data);
        setVolunteers(volunteerResult.data.data || []);
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Failed to load donation details.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  async function confirmSchedule(event) {
    event.preventDefault();
    if (!form.scheduled_date || !form.volunteer_id) {
      setError("Select a confirmed pickup date/time and eligible volunteer.");
      return;
    }
    try {
      setSubmitting(true);
      setError("");
      await api.post("/transactions/pickups", {
        donation_id: id,
        volunteer_id: form.volunteer_id,
        scheduled_date: new Date(form.scheduled_date).toISOString(),
        remarks: form.remarks,
      });
      navigate("/admin/pickups");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to confirm and assign pickup.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <main className="page-container"><p>Loading donation details...</p></main>;

  const address = [
    donation?.pickup_house_number,
    donation?.pickup_street,
    donation?.pickup_barangay,
    donation?.pickup_city_municipality,
  ].filter(Boolean).join(", ");

  return (
    <main className="page-container">
      <div className="admin-page-header">
        <div>
          <p className="eyebrow">Donations / Review request</p>
          <h1>Review the details. Plan the pickup.</h1>
          <p>{id} · Donation and pickup request review</p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {donation && (
        <form className="admin-review-layout" onSubmit={confirmSchedule}>
          <div className="admin-review-main">
            <section className="admin-card">
              <h2>Donation and donor</h2>
              <p>
                {donation.donor_id?.first_name} {donation.donor_id?.last_name}
                {donation.donor_id?.email ? ` · ${donation.donor_id.email}` : ""}
              </p>
              {donation.calamity_id?.calamity_name && (
                <p>{donation.calamity_id.calamity_name}{donation.calamity_id.city_municipality ? ` · ${donation.calamity_id.city_municipality}` : ""}</p>
              )}
            </section>

            <section className="admin-card">
              <h2>Donated items</h2>
              <table className="admin-table">
                <thead><tr><th>Item</th><th>Category</th><th>Quantity / Unit</th><th>Condition</th></tr></thead>
                <tbody>
                  {(donation.items || []).map((item) => (
                    <tr key={item._id}>
                      <td>{item.item_name}</td>
                      <td>{item.category}</td>
                      <td>{item.quantity} {item.unit}</td>
                      <td>{item.item_condition || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="admin-card">
              <h2>Pickup request</h2>
              <p>{address || "Pickup address not provided"}</p>
              {donation.remarks && <p>{donation.remarks}</p>}
              <p>Requested time: not yet confirmed</p>
            </section>

            <section className="admin-card">
              <h2>Review checklist</h2>
              <p>✓ Donation details reviewed</p>
              <p>✓ Pickup details reviewed</p>
            </section>
          </div>

          <aside className="admin-review-aside">
            <section className="admin-card">
              <h2>Confirm &amp; assign</h2>
              <label>Confirmed pickup date &amp; time *
                <input
                  required
                  type="datetime-local"
                  value={form.scheduled_date}
                  onChange={(event) => setForm((current) => ({ ...current, scheduled_date: event.target.value }))}
                />
              </label>
              <label>Volunteer driver *
                <SearchableSelect
                  required
                  value={form.volunteer_id}
                  onChange={(event) => setForm((current) => ({ ...current, volunteer_id: event.target.value }))}
                  options={volunteers.map((volunteer) => ({
                    value: volunteer._id,
                    label: `${volunteer.first_name} ${volunteer.last_name}`,
                  }))}
                  placeholder="Select an active volunteer"
                />
              </label>
              <label>Remarks
                <textarea
                  rows="3"
                  value={form.remarks}
                  onChange={(event) => setForm((current) => ({ ...current, remarks: event.target.value }))}
                />
              </label>
              <button className="admin-primary-button" type="submit" disabled={submitting}>
                {submitting ? "Confirming..." : "Confirm schedule & assign"}
              </button>
            </section>
          </aside>
        </form>
      )}
    </main>
  );
}
