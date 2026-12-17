import { useAuth } from "../../../context/AuthContext.jsx";
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import api from "../../../services/api.js";

export default function DonationReview() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const payload = location.state?.payload;
  const calamities = location.state?.calamities || [];
  const [accuracyConfirmed, setAccuracyConfirmed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!payload) {
    return (
      <main className="page-container">
        <div className="donor-review-empty">
          <p>No donation details are available to review.</p>
          <button type="button" className="button" onClick={() => navigate("/donations/create")}>Start a donation</button>
        </div>
      </main>
    );
  }

  const calamity = calamities.find((item) => item._id === payload.calamity_id);
  const address = [
    payload.pickup_house_number,
    payload.pickup_street,
    payload.pickup_barangay,
    payload.pickup_city_municipality,
  ].filter(Boolean).join(", ");

  async function submitDonation() {
    if (!accuracyConfirmed || submitting) return;
    try {
      setSubmitting(true);
      setError("");
      // The form keeps this draft in router state until the donor confirms it here.
      await api.post("/donations", payload);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to submit donation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-container donor-review-page">
      <div className="donor-page-header">
        <div>
          <p className="eyebrow">New donation / Review</p>
          <h1>One last look before you give.</h1>
          <p>Check items and pickup details before submission.</p>
        </div>
      </div>

      {error && <p className="error-message" role="alert">{error}</p>}

      <div className="donor-review-progress">
        <span>✓ Donation details</span>
        <span>✓ Pickup request</span>
        <strong>3 Review &amp; submit</strong>
      </div>

      <div className="donor-review-layout">
        <div className="donor-review-main">
          <section className="donor-review-card">
            <div>
              <h2>{calamity?.calamity_name || "Relief operation"}</h2>
              {calamity && <p>{calamity._id}{calamity.city_municipality ? ` · ${calamity.city_municipality}` : ""}</p>}
            </div>
            <div>
              <h2>{user?.first_name} {user?.last_name}</h2>
              <p>{user?.email}</p>
            </div>
          </section>

          <section className="donor-review-card">
            <div className="donor-review-card-heading">
              <h2>Your donated goods</h2>
              <button type="button" onClick={() => navigate("/donations/create/details", { state: { calamity_id: payload.calamity_id, draft: payload } })}>Edit items ↗</button>
            </div>
            <div className="donor-review-table-wrap">
              <table>
                <thead><tr><th>Item</th><th>Category</th><th>Quantity / Unit</th><th>Condition</th></tr></thead>
                <tbody>
                  {payload.items.map((item, index) => (
                    <tr key={`${item.item_name}-${index}`}>
                      <td>{item.item_name}</td>
                      <td>{item.category}</td>
                      <td>{item.quantity} {item.unit}</td>
                      <td>{item.item_condition || "Unspecified"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="donor-review-card">
            <div className="donor-review-card-heading">
              <h2>Requested pickup</h2>
              <button type="button" onClick={() => navigate("/donations/create/details", { state: { calamity_id: payload.calamity_id, draft: payload } })}>Edit details ↗</button>
            </div>
            <p>{address || "Pickup address not provided"}</p>
            {payload.donation_date && <p>{new Date(`${payload.donation_date}T12:00:00`).toLocaleDateString()}</p>}
          </section>
        </div>

        <aside className="donor-review-aside">
          <section className="donor-review-submit-card">
            <h2>Ready to send your support?</h2>
            <p>{payload.items.length} item types</p>
            <label>
              <input type="checkbox" checked={accuracyConfirmed} onChange={(event) => setAccuracyConfirmed(event.target.checked)} />
              I confirm that these items and pickup details are accurate.
            </label>
            <button type="button" className="button" disabled={!accuracyConfirmed || submitting} onClick={submitDonation}>
              {submitting ? "Submitting..." : "Submit donation & pickup request"}
            </button>
          </section>
          <section className="donor-review-explanation">
            <h2>A request is not a schedule.</h2>
            <p>An administrator reviews and confirms the pickup time and assigns a volunteer.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
