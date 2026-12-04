import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";

export default function ReportPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("Donated vs. received");

  useEffect(() => {
    api.get("/transactions")
      .then(({ data }) => setTransactions(data.data || []))
      .catch((requestError) => setError(requestError.response?.data?.message || "Failed to load reports."))
      .finally(() => setLoading(false));
  }, []);

  const reports = [
    ["Donations by calamity", "Where support is directed"],
    ["Donations by category", "Essential goods breakdown"],
    ["Pickup assignments", "Schedules and volunteers"],
    ["Pickup status", "Progress at every stage"],
    ["Received donations", "Verified goods received"],
    ["Donated vs. received", "Item-level comparison"],
    ["Volunteer activity", "Assigned and collected"],
    ["Overall summary", "Your operations at a glance"],
  ];

  const receipts = transactions.filter((transaction) => transaction.transaction_type === "Receiving");
  const rows = receipts.flatMap((receipt) =>
    (receipt.items || []).map((item) => ({
      donation: receipt.donation_id?._id || "—",
      item: item.item_name,
      unit: item.unit,
      donated: item.quantity,
      received: item.quantity,
    })),
  );

  return (
    <main className="page-container">
      <div className="admin-page-header">
        <div>
          <p className="eyebrow">Reports &amp; Transparency</p>
          <h1>A complete picture of your impact.</h1>
          <p>Understand what was donated, what moved, and what was actually received.</p>
        </div>
        <span className="admin-report-pill">In-app reports only</span>
      </div>

      <section className="admin-report-filters">
        <label>Date range<select><option>All dates</option></select></label>
        <label>Calamity / relief operation<select><option>All operations</option></select></label>
        <label>Donation category<select><option>All categories</option></select></label>
        <button type="button" className="admin-primary-button">Apply filters</button>
      </section>

      <div className="admin-reports-layout">
        <aside className="admin-report-selector">
          <h2>Explore reports</h2>
          {reports.map(([name, description]) => (
            <button
              type="button"
              key={name}
              className={selected === name ? "active" : ""}
              onClick={() => setSelected(name)}
            >
              <strong>{name}</strong>
              <span>{description}</span>
            </button>
          ))}
        </aside>

        <div className="admin-report-content">
          <section className="admin-card">
            <h2>{selected}</h2>
            <p>Compare donated and received goods using the same item and unit.</p>
            <ErrorMessage message={error} />
            {loading ? (
              <div className="admin-empty">Loading report records...</div>
            ) : rows.length === 0 ? (
              <div className="admin-empty">No verified impact records yet.</div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Donation / Item</th><th>Unit</th><th>Donated</th><th>Received</th><th>Difference</th></tr></thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={`${row.donation}-${row.item}-${index}`}>
                        <td>{row.donation} / {row.item}</td><td>{row.unit}</td><td>{row.donated}</td><td>{row.received}</td><td>{row.donated - row.received}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-card">
            <h2>Different goods. Accurate comparisons.</h2>
            <div className="admin-calculation-grid">
              <article><strong>Donated</strong><p>Quantity recorded by the donor.</p></article>
              <article><strong>Received</strong><p>Quantity checked by the receiver.</p></article>
              <article><strong>Difference</strong><p>Donated minus actually received.</p></article>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
