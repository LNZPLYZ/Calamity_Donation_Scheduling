import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../../services/api.js";

export default function CalamitySelection() {
  const navigate = useNavigate();
  const [calamities, setCalamities] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/calamities")
      .then(({ data }) => setCalamities((data.data || []).filter((item) => item.status === "Active")))
      .catch((requestError) => setError(requestError.response?.data?.message || "Failed to load calamities."))
      .finally(() => setLoading(false));
  }, []);

  const visible = calamities.filter((item) => {
    const text = `${item.calamity_name || ""} ${item.city_municipality || ""} ${item.province || ""}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  const selected = calamities.find((item) => item._id === selectedId);

  function continueToDonation() {
    if (!selected) return;
    navigate("/donations/create/details", { state: { calamity_id: selected._id } });
  }

  return (
    <main className="page-container donor-calamity-selection">
      <div className="donor-page-header">
        <div>
          <p className="eyebrow">New donation / Select calamity</p>
          <h1>Choose where your help goes.</h1>
          <p>Select an active operation before adding donated goods.</p>
        </div>
      </div>

      {error && <p className="error-message" role="alert">{error}</p>}

      <div className="donor-calamity-toolbar">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by calamity or location"
        />
        <select aria-label="Status filter" defaultValue="Active">
          <option value="Active">Active operations</option>
        </select>
      </div>

      <div className="donor-calamity-layout">
        <section className="donor-calamity-list">
          {loading ? (
            <p>Loading active operations...</p>
          ) : visible.length === 0 ? (
            <p>No active operations found.</p>
          ) : visible.map((calamity) => (
            <button
              type="button"
              key={calamity._id}
              className={`donor-calamity-card ${selectedId === calamity._id ? "selected" : ""}`}
              onClick={() => setSelectedId(calamity._id)}
            >
              <div>
                <strong>{calamity.calamity_name}</strong>
                <span>{calamity.city_municipality || calamity.province || "Location not specified"}</span>
                <p>{calamity.description || "Support affected households with essential goods."}</p>
              </div>
              <span className="donor-calamity-status">Active</span>
            </button>
          ))}
        </section>

        <aside className="donor-calamity-aside">
          <section className="donor-calamity-summary">
            <p className="donor-summary-label">Your selected operation</p>
            <h2>{selected?.calamity_name || "No operation selected"}</h2>
            {selected && <small>{selected._id}</small>}
            <p><strong>Location</strong>{selected?.city_municipality || selected?.province || "Not specified"}</p>
          </section>
          <button
            type="button"
            className="button donor-continue-button"
            disabled={!selected}
            onClick={continueToDonation}
          >
            Continue to donation →
          </button>
          <section className="donor-calamity-tip">
            <h2>Start with what you can share.</h2>
            <p>The next page records category, quantity, unit, and condition.</p>
            <p>Goods only. No online payments.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
