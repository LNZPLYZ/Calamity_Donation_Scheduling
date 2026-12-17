import { useState, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../../services/api.js";
import { useAuth } from "../../../context/AuthContext.jsx";

const itemCategories = [
  "Food",
  "Water",
  "Clothing",
  "Hygiene",
  "Medical Supplies",
  "Shelter Supplies",
  "Cleaning Supplies",
  "Baby Supplies",
  "Emergency Supplies",
  "Education Supplies",
  "Livelihood Supplies",
  "Other",
];

const createEmptyItem = () => ({
  item_name: "",
  category: "",
  quantity: "",
  unit: "",
  item_condition: "",
});

export default function DonationForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const location = useLocation();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const isAdministrator = user?.role === "Administrator";

  const [submitting, setSubmitting] = useState(false);
  const locationCalamityId = location.state?.calamity_id || "";
  const draft = location.state?.draft;

  const [donation, setDonation] = useState({
    calamity_id: draft?.calamity_id || locationCalamityId,
    donation_date: draft?.donation_date || new Date().toLocaleDateString("en-CA"),
    pickup_house_number: draft?.pickup_house_number || "",
    pickup_street: draft?.pickup_street || "",
    pickup_barangay: draft?.pickup_barangay || "",
    pickup_city_municipality: draft?.pickup_city_municipality || "",
    pickup_province: draft?.pickup_province || "",
    pickup_postal_code: draft?.pickup_postal_code || "",
    remarks: draft?.remarks || "",
  });

  const [items, setItems] = useState(
    draft?.items?.length
      ? draft.items.map((item) => ({
          item_name: item.item_name || "",
          category: item.category || "",
          quantity: item.quantity ?? "",
          unit: item.unit || "",
          item_condition: item.item_condition || "",
        }))
      : [createEmptyItem()],
  );
  const [message, setMessage] = useState("");
  const [loadingDonation, setLoadingDonation] = useState(false);
  const [calamities, setCalamities] = useState([]);

  useEffect(() => {
    const fetchCalamities = async () => {
      try {
        const { data } = await api.get("/calamities");
        setCalamities(data.data || []);
      } catch (error) {
        console.error("Failed to load calamities:", error);
      }
    };

    fetchCalamities();
  }, []);

  useEffect(() => {
    if (!isEditing) return;

    const fetchDonation = async () => {
      setLoadingDonation(true);

      try {
        const { data } = isAdministrator
          ? await api.get(`/donations/${id}`)
          : await api.get("/donations/mine");
        const existingDonation = isAdministrator
          ? data.data
          : data.data.find((donation) => donation._id === id);

        if (!existingDonation) {
          setMessage("Donation not found.");
          return;
        }

        // Load donation information
        setDonation({
          calamity_id:
            existingDonation.calamity_id?._id ||
            existingDonation.calamity_id ||
            "",
          donation_date: existingDonation.donation_date
            ? new Date(existingDonation.donation_date)
                .toISOString()
                .split("T")[0]
            : "",
          pickup_house_number: existingDonation.pickup_house_number || "",
          pickup_street: existingDonation.pickup_street || "",
          pickup_barangay: existingDonation.pickup_barangay || "",
          pickup_city_municipality:
            existingDonation.pickup_city_municipality || "",
          pickup_province: existingDonation.pickup_province || "",
          pickup_postal_code: existingDonation.pickup_postal_code || "",
          remarks: existingDonation.remarks || "",
        });

        // Load existing donation items
        setItems(
          existingDonation.items?.length > 0
            ? existingDonation.items.map((item) => ({
                item_name: item.item_name || "",
                category: item.category || "",
                quantity: item.quantity ?? "",
                unit: item.unit || "",
                item_condition: item.item_condition || "",
              }))
            : [createEmptyItem()],
        );
      } catch (error) {
        console.error("Failed to load donation:", error);
        setMessage("Failed to load donation details.");
      } finally {
        setLoadingDonation(false);
      }
    };

    fetchDonation();
  }, [id, isEditing, isAdministrator]);

  // Update donation information
  const handleDonationChange = (e) => {
    const { name, value } = e.target;

    setDonation((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Update a specific donation item
  const handleItemChange = (index, e) => {
    const { name, value } = e.target;

    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [name]: value } : item)),
    );
  };

  // Add another donation item
  const addItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  // Remove a donation item
  const removeItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // New donations are handed to the review step; edits are saved directly.
  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setMessage("");
    setSubmitting(true);

    try {
      const payload = {
        ...donation,
        calamity_id: donation.calamity_id || null,
        items: items.map((item) => ({
          ...item,
          quantity: Number(item.quantity),
        })),
      };

      if (!isEditing) {
        navigate("/donations/review", { state: { payload, calamities } });
        setSubmitting(false);
        return;
      }

      const { data } = isEditing
        ? await api.put(`/donations/${id}`, payload)
        : await api.post("/donations", payload);

      console.log(isEditing ? "Donation updated:" : "Donation created:", data);

      setMessage(
        data.message ||
          (isEditing
            ? "Donation updated successfully!"
            : "Donation submitted successfully!"),
      );

      navigate("/dashboard");
    } catch (error) {
      console.error(
        "Donation submission error:",
        error.response?.data || error.message,
      );

      setMessage(error.response?.data?.message || "Failed to submit donation.");
    } finally {
      setSubmitting(false);
    }
  }
  if (loadingDonation) {
    return (
      <div className="page-container donation-form-page">
        <p>Loading donation details...</p>
      </div>
    );
  }

  const selectedCalamity = calamities.find(
    (calamity) => calamity._id === donation.calamity_id,
  );

  const summaryAddress = [
    donation.pickup_house_number,
    donation.pickup_street,
    donation.pickup_barangay,
    donation.pickup_city_municipality,
  ].filter(Boolean).join(", ");

  return (
    <div className="page-container donation-form-page">
      <div className="donation-form-header">
        <div>
          <p className="eyebrow">Donation Management</p>
          <h1>{isEditing ? "Edit Donation" : "Create Donation"}</h1>
          <p className="dashboard-subtitle">
            {isEditing
              ? "Update your donation details and donated items."
              : "Provide the donation details and items you would like to donate."}
          </p>
        </div>

        <button
          type="button"
          className="button donation-cancel-button"
          onClick={() => navigate(-1)}
        >
          Back
        </button>
      </div>

      <div className="donation-progress" aria-label="Donation form progress">
        <div className="donation-progress-step active">
          <span>1</span>
          <strong>Donation details</strong>
        </div>
        <div className="donation-progress-step">
          <span>2</span>
          <strong>Pickup request</strong>
        </div>
        <div className="donation-progress-step">
          <span>3</span>
          <strong>Review &amp; submit</strong>
        </div>
      </div>

      <form className="donation-form" onSubmit={handleSubmit}>
        {/* Donation Information */}
        <section className="donation-form-section">
          <div className="donation-section-heading">
            <span className="donation-section-number">01</span>
            <div>
              <h2>Donation Information</h2>
              <p>Provide the basic information about your donation.</p>
            </div>
          </div>

          <div className="donation-form-grid">
            <div className="input-field">
              <label htmlFor="calamity_id">Related Calamity</label>

              <select
                id="calamity_id"
                name="calamity_id"
                value={donation.calamity_id}
                onChange={handleDonationChange}
              >
                <option value="">Select a calamity (optional)</option>
                {calamities.map((calamity) => (
                  <option key={calamity._id} value={calamity._id}>
                    {calamity.calamity_name}
                    {calamity.city_municipality
                      ? ` - ${calamity.city_municipality}`
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="input-field">
              <label htmlFor="donation_date">Donation Date</label>

              <input
                type="date"
                id="donation_date"
                name="donation_date"
                value={donation.donation_date}
                onChange={handleDonationChange}
                required
              />
            </div>

            <div className="input-field donation-full-width">
              <label htmlFor="remarks">Remarks</label>

              <textarea
                id="remarks"
                name="remarks"
                value={donation.remarks}
                onChange={handleDonationChange}
                placeholder="Additional information about your donation..."
                rows={4}
              />
            </div>
          </div>
        </section>

        {/* Donation Items */}
        <section className="donation-form-section">
          <div className="donation-section-heading">
            <span className="donation-section-number">02</span>
            <div>
              <h2>Donation Items</h2>
              <p>Add all the items included in your donation.</p>
            </div>
          </div>

          <div className="donation-items-list">
            {items.map((item, index) => (
              <div className="donation-item-card" key={index}>
                <div className="donation-item-header">
                  <h3>Item #{index + 1}</h3>

                  {items.length > 1 && (
                    <button
                      type="button"
                      className="donation-remove-item"
                      onClick={() => removeItem(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="donation-form-grid">
                  <div className="input-field">
                    <label htmlFor={`item_name_${index}`}>Item Name</label>

                    <input
                      type="text"
                      id={`item_name_${index}`}
                      name="item_name"
                      value={item.item_name}
                      onChange={(e) => handleItemChange(index, e)}
                      placeholder="e.g. Rice, Canned Goods, Blankets"
                      required
                    />
                  </div>

                  <div className="input-field">
                    <label htmlFor={`category_${index}`}>Category</label>

                    <select
                      id={`category_${index}`}
                      name="category"
                      value={item.category}
                      onChange={(e) => handleItemChange(index, e)}
                      required
                    >
                      <option value="">Select category</option>

                      {itemCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="input-field">
                    <label htmlFor={`quantity_${index}`}>Quantity</label>

                    <input
                      type="number"
                      id={`quantity_${index}`}
                      name="quantity"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, e)}
                      min="0.000001"
                      step="any"
                      placeholder="Enter quantity"
                      required
                    />
                  </div>

                  <div className="input-field">
                    <label htmlFor={`unit_${index}`}>Unit</label>

                    <input
                      type="text"
                      id={`unit_${index}`}
                      name="unit"
                      value={item.unit}
                      onChange={(e) => handleItemChange(index, e)}
                      placeholder="e.g. pcs, kg, packs, boxes"
                    />
                  </div>

                  <div className="input-field donation-full-width">
                    <label htmlFor={`condition_${index}`}>Item Condition</label>

                    <select
                      id={`condition_${index}`}
                      name="item_condition"
                      value={item.item_condition}
                      onChange={(e) => handleItemChange(index, e)}
                    >
                      <option value="">Select item condition</option>
                      <option value="New">New</option>
                      <option value="Good">Good</option>
                      <option value="Fair">Fair</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="donation-add-item-button"
            onClick={addItem}
          >
            + Add Another Item
          </button>
        </section>

        {/* Pickup Address */}
        <section className="donation-form-section">
          <div className="donation-section-heading">
            <span className="donation-section-number">03</span>
            <div>
              <h2>Pickup Address</h2>
              <p>Where should the donation be collected?</p>
            </div>
          </div>

          <div className="donation-form-grid">
            <div className="input-field">
              <label htmlFor="pickup_house_number">House Number</label>

              <input
                type="text"
                id="pickup_house_number"
                name="pickup_house_number"
                value={donation.pickup_house_number}
                onChange={handleDonationChange}
                placeholder="House / Unit number"
              />
            </div>

            <div className="input-field">
              <label htmlFor="pickup_street">Street</label>

              <input
                type="text"
                id="pickup_street"
                name="pickup_street"
                value={donation.pickup_street}
                onChange={handleDonationChange}
                placeholder="Street name"
              />
            </div>

            <div className="input-field">
              <label htmlFor="pickup_barangay">Barangay</label>

              <input
                type="text"
                id="pickup_barangay"
                name="pickup_barangay"
                value={donation.pickup_barangay}
                onChange={handleDonationChange}
                placeholder="Barangay"
              />
            </div>

            <div className="input-field">
              <label htmlFor="pickup_city_municipality">
                City / Municipality
              </label>

              <input
                type="text"
                id="pickup_city_municipality"
                name="pickup_city_municipality"
                value={donation.pickup_city_municipality}
                onChange={handleDonationChange}
                placeholder="City or municipality"
              />
            </div>

            <div className="input-field">
              <label htmlFor="pickup_province">Province</label>

              <input
                type="text"
                id="pickup_province"
                name="pickup_province"
                value={donation.pickup_province}
                onChange={handleDonationChange}
                placeholder="Province"
              />
            </div>

            <div className="input-field">
              <label htmlFor="pickup_postal_code">Postal Code</label>

              <input
                type="text"
                id="pickup_postal_code"
                name="pickup_postal_code"
                value={donation.pickup_postal_code}
                onChange={handleDonationChange}
                placeholder="Postal code"
              />
            </div>
          </div>
        </section>

        <aside className="donation-summary-aside" aria-label="Donation summary">
          <section className="donation-summary-card">
            <h2>Your donation, at a glance</h2>
            <p className="donation-summary-label">Related calamity</p>
            <strong>
              {selectedCalamity?.calamity_name || "Not selected"}
            </strong>

            <p className="donation-summary-label">Items</p>
            <div className="donation-summary-items">
              {items.map((item, index) => (
                <div key={index}>
                  <span>{item.item_name || `Item ${index + 1}`}</span>
                  <strong>
                    {item.quantity || "0"} {item.unit || ""}
                  </strong>
                </div>
              ))}
            </div>

            <p className="donation-summary-label">Pickup address</p>
            <strong>{summaryAddress || "Not provided"}</strong>
          </section>

          <section className="donation-next-card">
            <h2>What happens next?</h2>
            <ol>
              <li>
                <span>1</span>
                <strong>We review your request</strong>
              </li>
              <li>
                <span>2</span>
                <strong>A volunteer collects your goods</strong>
              </li>
              <li>
                <span>3</span>
                <strong>A receiver verifies your donation</strong>
              </li>
            </ol>
          </section>
        </aside>

        {/* Form Submission */}
        <div className="donation-form-actions">
          <button
            type="button"
            className="donation-secondary-button"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="button donation-submit-button"
            disabled={submitting}
          >
            {submitting
              ? isEditing
                ? "Saving Changes..."
                : "Submitting Donation..."
              : isEditing
                ? "Save Changes"
                : "Submit Donation"}
          </button>
        </div>

        {message && (
          <p className="success-message donation-form-message">{message}</p>
        )}
      </form>
    </div>
  );
}
