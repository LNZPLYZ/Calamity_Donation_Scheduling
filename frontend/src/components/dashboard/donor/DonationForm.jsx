
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const itemCategories = [
  'Food',
  'Water',
  'Clothing',
  'Hygiene',
  'Medical Supplies',
  'Shelter Supplies',
  'Cleaning Supplies',
  'Baby Supplies',
  'Emergency Supplies',
  'Education Supplies',
  'Livelihood Supplies',
  'Financial Assistance',
  'Other',
];

const createEmptyItem = () => ({
  item_name: '',
  category: '',
  quantity: '',
  unit: '',
  item_condition: '',
});



export default function DonationForm() {
  const navigate = useNavigate();

  const [donation, setDonation] = useState({
    calamity_id: '',
    donation_date: new Date().toLocaleDateString('en-CA'),
    pickup_house_number: '',
    pickup_street: '',
    pickup_barangay: '',
    pickup_city_municipality: '',
    pickup_province: '',
    pickup_postal_code: '',
    remarks: '',
  });

  const [items, setItems] = useState([createEmptyItem()]);
  const [message, setMessage] = useState('');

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
      prev.map((item, i) =>
        i === index ? { ...item, [name]: value } : item
      )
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

  // Temporary submission handler (backend connection comes later)
  const handleSubmit = (e) => {
    e.preventDefault();

    setMessage(
      'Form completed successfully. Backend submission is not yet connected.'
    );

    console.log({
      donation,
      items,
    });
  };

  return (
    <div className="page-container donation-form-page">
      <div className="donation-form-header">
        <div>
          <p className="eyebrow">Donation Management</p>
          <h1>Create Donation</h1>
          <p className="dashboard-subtitle">
            Provide the donation details and items you would like to donate.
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
              </select>

              <small>
                Calamity selection will be connected to your database later.
              </small>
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

        {/* Form Submission */}
        <div className="donation-form-actions">
          <button
            type="button"
            className="donation-secondary-button"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>


          <button type="handleSubmit" className="button donation-submit-button">
            Submit Donation
          </button>
        </div>

        {message && (
          <p className="success-message donation-form-message">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}
