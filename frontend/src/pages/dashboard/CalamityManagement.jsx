import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import SearchableSelect from "../../components/common/SearchableSelect.jsx";

const emptyForm = {
  calamity_name: "",
  calamity_type: "",
  description: "",
  province: "",
  city_municipality: "",
  barangay: "",
  street: "",
  specific_address: "",
  start_date: "",
  status: "Active",
};

export default function CalamityManagement() {
  const [calamities, setCalamities] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadCalamities() {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/calamities");
      setCalamities(data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to load calamities.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCalamities();
  }, []);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function editCalamity(calamity) {
    setEditingId(calamity._id);
    setForm({
      ...emptyForm,
      ...calamity,
      start_date: calamity.start_date
        ? new Date(calamity.start_date).toISOString().split("T")[0]
        : "",
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function submitCalamity(event) {
    event.preventDefault();
    try {
      setError("");
      if (editingId) {
        await api.put(`/calamities/${editingId}`, form);
      } else {
        await api.post("/calamities", form);
      }
      resetForm();
      await loadCalamities();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to save calamity.");
    }
  }

  async function deleteCalamity(calamity) {
    if (!window.confirm(`Delete ${calamity.calamity_name}?`)) return;
    try {
      await api.delete(`/calamities/${calamity._id}`);
      await loadCalamities();
      if (editingId === calamity._id) resetForm();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to delete calamity.");
    }
  }

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Administrator</p>
          <h1>Calamity Management</h1>
          <p>Create and maintain calamity records used by donations and requests.</p>
        </div>
      </div>

      <ErrorMessage message={error} />

      <section className="dashboard-section">
        <h2>{editingId ? "Edit Calamity" : "Create Calamity"}</h2>
        <form className="donation-form-grid calamity-form" onSubmit={submitCalamity}>
          <div className="input-field">
            <label htmlFor="calamity_name">Calamity Name</label>
            <input id="calamity_name" name="calamity_name" value={form.calamity_name} onChange={updateField} required />
          </div>
          <div className="input-field">
            <label htmlFor="calamity_type">Calamity Type</label>
            <input id="calamity_type" name="calamity_type" value={form.calamity_type} onChange={updateField} required />
          </div>
          <div className="input-field">
            <label htmlFor="start_date">Start Date</label>
            <input id="start_date" name="start_date" type="date" value={form.start_date} onChange={updateField} />
          </div>
          <div className="input-field">
            <label htmlFor="status">Status</label>
            <SearchableSelect
              id="status"
              name="status"
              value={form.status}
              onChange={updateField}
              options={["Active", "Monitoring", "Resolved"].map((status) => ({ value: status, label: status }))}
              clearable={false}
              placeholder="Select status"
            />
          </div>
          {["province", "city_municipality", "barangay", "street", "specific_address"].map((field) => (
            <div className="input-field" key={field}>
              <label htmlFor={field}>{field.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())}</label>
              <input id={field} name={field} value={form[field]} onChange={updateField} />
            </div>
          ))}
          <div className="input-field donation-full-width">
            <label htmlFor="description">Description</label>
            <textarea id="description" name="description" rows="3" value={form.description} onChange={updateField} />
          </div>
          <div className="donation-full-width">
            <button className="button" type="submit">{editingId ? "Save Changes" : "Create Calamity"}</button>
            {editingId && <button className="button" type="button" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="dashboard-section">
        <h2>Calamity Records</h2>
        {loading ? <p>Loading calamities...</p> : (
          <div className="table-container">
            <table className="donations-table">
              <thead>
                <tr><th>Name</th><th>Type</th><th>Location</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {calamities.length === 0 ? (
                  <tr><td colSpan="5" className="empty-state">No calamities found.</td></tr>
                ) : calamities.map((calamity) => (
                  <tr key={calamity._id}>
                    <td>{calamity.calamity_name}</td>
                    <td>{calamity.calamity_type}</td>
                    <td>{[calamity.city_municipality, calamity.province].filter(Boolean).join(", ") || "Not specified"}</td>
                    <td>{calamity.status}</td>
                    <td>
                      <div className="action-buttons">
                        <button className="action-button edit-button" type="button" onClick={() => editCalamity(calamity)}>Edit</button>
                        <button className="action-button" type="button" onClick={() => deleteCalamity(calamity)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
