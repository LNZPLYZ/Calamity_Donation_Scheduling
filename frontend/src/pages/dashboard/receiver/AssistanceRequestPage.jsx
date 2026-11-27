import { useState } from "react";
import ErrorMessage from "../../../components/common/ErrorMessage.jsx";
import Button from "../../../components/common/Button.jsx";
import InputField from "../../../components/common/InputField.jsx";
import api from "../../../services/api.js";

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
  "Financial Assistance",
  "Other",
];

export default function AssistanceRequestPage() {
  const [requestReason, setRequestReason] = useState("");
  const [items, setItems] = useState([
    {
      item_name: "",
      category: "",
      quantity: 1,
      unit: "",
      remarks: "",
    },
  ]);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Add another item to the request
  const handleAddItem = () => {
    setItems([
      ...items,
      {
        item_name: "",
        category: "",
        quantity: 1,
        unit: "",
        remarks: "",
      },
    ]);
  };

  // Remove an item from the request
  const handleRemoveItem = (index) => {
    if (items.length === 1) {
      setErrorMessage("At least one item is required.");
      return;
    }

    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems);
    setErrorMessage("");
  };

  // Validate the request form
  const validateForm = () => {
    if (!requestReason.trim()) {
      setErrorMessage("Please provide a reason for your assistance request.");
      return false;
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      if (!item.item_name.trim()) {
        setErrorMessage(`Please enter the item name for Item ${i + 1}.`);
        return false;
      }

      if (!item.category) {
        setErrorMessage(`Please select a category for Item ${i + 1}.`);
        return false;
      }

      if (!item.quantity || Number(item.quantity) <= 0) {
        setErrorMessage(`Please enter a valid quantity for Item ${i + 1}.`);
        return false;
      }

      if (!item.unit.trim()) {
        setErrorMessage(`Please enter the unit for Item ${i + 1}.`);
        return false;
      }
    }

    setErrorMessage("");
    return true;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await api.post("/assistance-requests", {
        request_reason: requestReason,
        items,
      });

      setSuccessMessage(
        response.data.message || "Assistance request submitted successfully!",
      );

      // Reset the form after successful submission
      setRequestReason("");

      setItems([
        {
          item_name: "",
          category: "",
          quantity: 1,
          unit: "",
          remarks: "",
        },
      ]);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ||
          "Failed to submit assistance request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="receiver-dashboard">
      <div className="receiver-dashboard-header">
        <h1>Request Assistance</h1>
        <p>Submit a request for the supplies you need.</p>
      </div>

      <form className="receiver-assistance-form" onSubmit={handleSubmit}>
        <div className="receiver-form-section">
          <h2>Request Information</h2>

          <div className="receiver-form-group">
            <label htmlFor="request_reason">Reason for Request</label>

            <textarea
              id="request_reason"
              name="request_reason"
              rows="4"
              placeholder="Explain why you need assistance..."
              value={requestReason}
              onChange={(e) => {
                setRequestReason(e.target.value);
                setErrorMessage("");
              }}
            />
          </div>
        </div>

        <div className="receiver-form-section">
          <div className="receiver-request-item-header">
            <h2>Requested Items</h2>

            <Button
              type="button"
              className="receiver-add-item-btn"
              onClick={handleAddItem}
            >
              + Add Another Item
            </Button>
          </div>

          {items.map((item, index) => (
            <div className="receiver-request-item-card" key={index}>
              <div className="receiver-request-item-header">
                <h3>Item {index + 1}</h3>

                {items.length > 1 && (
                  <Button
                    type="button"
                    className="receiver-remove-item-btn"
                    onClick={() => handleRemoveItem(index)}
                  >
                    Remove
                  </Button>
                )}
              </div>

              <div className="receiver-form-row">
                <div className="receiver-form-group">
                  <InputField
                    name={`item_name_${index}`}
                    label="Item Name"
                    placeholder="e.g. Rice, canned goods, blankets"
                    value={item.item_name}
                    onChange={(e) => {
                      const updatedItems = [...items];

                      updatedItems[index] = {
                        ...updatedItems[index],
                        item_name: e.target.value,
                      };

                      setItems(updatedItems);
                      setErrorMessage("");
                    }}
                  />
                </div>

                <div className="receiver-form-group">
                  <label htmlFor={`category_${index}`}>Category</label>

                  <select
                    id={`category_${index}`}
                    name={`category_${index}`}
                    value={item.category}
                    onChange={(e) => {
                      const updatedItems = [...items];

                      updatedItems[index] = {
                        ...updatedItems[index],
                        category: e.target.value,
                      };

                      setItems(updatedItems);
                      setErrorMessage("");
                    }}
                  >
                    <option value="">Select a category</option>

                    {itemCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="receiver-form-row">
                <div className="receiver-form-group">
                  <InputField
                    name={`quantity_${index}`}
                    label="Quantity"
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => {
                      const updatedItems = [...items];

                      updatedItems[index] = {
                        ...updatedItems[index],
                        quantity: e.target.value,
                      };

                      setItems(updatedItems);
                      setErrorMessage("");
                    }}
                  />
                </div>

                <div className="receiver-form-group">
                  <InputField
                    name={`unit_${index}`}
                    label="Unit"
                    placeholder="e.g. pcs, packs, kg, liters"
                    value={item.unit}
                    onChange={(e) => {
                      const updatedItems = [...items];

                      updatedItems[index] = {
                        ...updatedItems[index],
                        unit: e.target.value,
                      };

                      setItems(updatedItems);
                      setErrorMessage("");
                    }}
                  />
                </div>
              </div>

              <div className="receiver-form-group">
                <InputField
                  name={`remarks_${index}`}
                  label="Remarks (Optional)"
                  placeholder="Additional details about this item"
                  value={item.remarks}
                  onChange={(e) => {
                    const updatedItems = [...items];

                    updatedItems[index] = {
                      ...updatedItems[index],
                      remarks: e.target.value,
                    };

                    setItems(updatedItems);
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <ErrorMessage message={errorMessage} />

        {successMessage && (
          <p className="receiver-form-message success">{successMessage}</p>
        )}

        <div className="receiver-form-actions">
          <Button
            type="submit"
            className="receiver-form-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Submitting Request..." : "Submit Request"}
          </Button>
        </div>
      </form>
    </div>
  );
}
