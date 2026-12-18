import { useEffect, useState } from "react";
import api from "../../services/api.js";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import SearchableSelect from "../../components/common/SearchableSelect.jsx";

const REPORTS = [
  ["donations-by-calamity", "Donations by Calamity", "Where support is directed"],
  ["donations-by-category", "Donations by Category", "Essential goods breakdown"],
  ["pickup-assignments", "Pickup Assignments", "Schedules and volunteers"],
  ["pickup-status", "Pickup Status", "Progress at every stage"],
  ["received-donations", "Received Donations", "Verified goods received"],
  ["donated-vs-received", "Donated vs. Received", "Item-level comparison"],
  ["volunteer-activity", "Volunteer Activity", "Assigned and collected"],
  ["summary", "Overall Summary", "Operations at a glance"],
];

const CATEGORIES = [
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

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function formatQuantity(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : "0";
}

function formatStatusBreakdown(value) {
  if (!value || typeof value !== "object") return "—";
  return Object.entries(value)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => `${status}: ${count}`)
    .join(", ") || "—";
}

function csvValue(value) {
  if (value === null || value === undefined) return "";
  const text =
    typeof value === "object" ? formatStatusBreakdown(value) : String(value);
  // Quote every cell and double embedded quotes so commas and newlines stay within a field.
  return `"${text.replaceAll('"', '""')}"`;
}

export default function ReportPage() {
  const [selected, setSelected] = useState("donations-by-calamity");
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [calamities, setCalamities] = useState([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [calamityId, setCalamityId] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReport(reportType = selected, filters = null) {
    const activeFilters = filters || {
      dateFrom,
      dateTo,
      calamityId,
      category,
    };
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get(`/reports/${reportType}`, {
        params: {
          dateFrom: activeFilters.dateFrom || undefined,
          dateTo: activeFilters.dateTo || undefined,
          calamityId: activeFilters.calamityId || undefined,
          category: activeFilters.category || undefined,
        },
      });
      setRows(Array.isArray(data.data) ? data.data : []);
      setSummary(reportType === "summary" ? data.data : null);
    } catch (requestError) {
      setRows([]);
      setSummary(null);
      setError(
        requestError.response?.data?.message ||
          "Failed to load report records.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    api
      .get("/calamities")
      .then(({ data }) => setCalamities(data.data || []))
      .catch(() => setCalamities([]));
  }, []);

  useEffect(() => {
    loadReport(selected);
  }, [selected]);

  function applyFilters(event) {
    event.preventDefault();
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError("Date From must not be later than Date To.");
      return;
    }
    loadReport(selected);
  }

  function resetFilters() {
    setDateFrom("");
    setDateTo("");
    setCalamityId("");
    setCategory("");
    setError("");
    loadReport(selected, {
      dateFrom: "",
      dateTo: "",
      calamityId: "",
      category: "",
    });
  }

  function exportCsv() {
    let columns;
    let bodyRows;
    if (selected === "summary") {
      if (!summary) return;
      columns = [
        { label: "Statistic", value: (row) => row.label },
        { label: "Value", value: (row) => row.value },
      ];
      bodyRows = getSummaryRows(summary);
    } else {
      columns = getColumns(selected);
      bodyRows = rows;
    }
    const header = columns.map((column) => csvValue(column.label)).join(",");
    const body = bodyRows.map((row) =>
      columns.map((column) => csvValue(column.value(row))).join(","),
    );
    const csv = [header, ...body].join("\r\n");
    // Download the generated report locally without sending it to another service.
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selected}${dateFrom ? `-from-${dateFrom}` : ""}${dateTo ? `-to-${dateTo}` : ""}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const selectedReport =
    REPORTS.find(([key]) => key === selected)?.[1] || "Report";

  return (
    <main className="page-container">
      <div className="admin-page-header">
        <div>
          <p className="eyebrow">Reports &amp; Transparency</p>
          <h1>A complete picture of your impact.</h1>
          <p>Understand what was donated, moved, received, and recorded.</p>
        </div>
        <button
          type="button"
          className="admin-primary-button"
          onClick={exportCsv}
          disabled={
            loading ||
            (selected === "summary" ? !summary : rows.length === 0)
          }
        >
          Export CSV
        </button>
      </div>

      <form className="admin-report-filters" onSubmit={applyFilters}>
        <label>
          Date From
          <input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </label>
        <label>
          Date To
          <input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </label>
        <label>
          Calamity
          <SearchableSelect
            value={calamityId}
            onChange={(event) => setCalamityId(event.target.value)}
            options={calamities.map((calamity) => ({
              value: calamity._id,
              label: calamity.calamity_name,
            }))}
            placeholder="All operations"
          />
        </label>
        <label>
          Category
          <SearchableSelect
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            options={CATEGORIES.map((item) => ({ value: item, label: item }))}
            placeholder="All categories"
          />
        </label>
        <div className="admin-filter-actions">
          <button type="submit" className="admin-primary-button" disabled={loading}>
            Apply Filters
          </button>
          <button type="button" className="admin-secondary-button" onClick={resetFilters}>
            Reset
          </button>
        </div>
      </form>

      <div className="admin-reports-layout">
        <aside className="admin-report-selector">
          <h2>Explore reports</h2>
          {REPORTS.map(([key, name, description]) => (
            <button
              type="button"
              key={key}
              className={selected === key ? "active" : ""}
              onClick={() => setSelected(key)}
            >
              <strong>{name}</strong>
              <span>{description}</span>
            </button>
          ))}
        </aside>

        <div className="admin-report-content">
          <section className="admin-card">
            <h2>{selectedReport}</h2>
            <ErrorMessage message={error} />

            {loading ? (
              <div className="admin-empty">Loading report records...</div>
            ) : selected === "summary" ? (
              renderSummary(summary)
            ) : rows.length === 0 ? (
              <div className="admin-empty">No records match the selected report and filters.</div>
            ) : (
              renderTable(selected, rows)
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function getColumns(reportType) {
  const configs = {
    "donations-by-calamity": [
      ["Calamity", (row) => row.calamity_name],
      ["Donations", (row) => row.donation_count],
      ["Total quantity", (row) => formatQuantity(row.total_quantity)],
      ["Status breakdown", (row) => formatStatusBreakdown(row.status_breakdown)],
    ],
    "donations-by-category": [
      ["Category", (row) => row.category],
      ["Donated item records", (row) => row.donated_item_count],
      ["Total quantity", (row) => formatQuantity(row.total_quantity)],
      ["Status breakdown", (row) => formatStatusBreakdown(row.status_breakdown)],
    ],
    "pickup-assignments": [
      ["Transaction ID", (row) => row.transaction_id],
      ["Donation ID", (row) => row.donation_id],
      ["Volunteer", (row) => row.volunteer],
      ["Donor", (row) => row.donor],
      ["Pickup address", (row) => row.pickup_address],
      ["Scheduled date", (row) => formatDate(row.scheduled_date)],
      ["Status", (row) => row.pickup_status],
    ],
    "pickup-status": [
      ["Pickup status", (row) => row.status],
      ["Count", (row) => row.count],
    ],
    "received-donations": [
      ["Donation ID", (row) => row.donation_id],
      ["Donor", (row) => row.donor],
      ["Received date", (row) => formatDate(row.received_date)],
      ["Receiver / Administrator", (row) => row.receiver],
      ["Items received", (row) => (row.items || []).map((item) => item.item_name).join(", ") || "—"],
      ["Actual quantities", (row) => (row.items || []).map((item) => `${item.received_quantity} ${item.unit || ""}`).join(", ") || "—"],
    ],
    "donated-vs-received": [
      ["Donation ID", (row) => row.donation_id],
      ["Item name", (row) => row.item_name],
      ["Category", (row) => row.category],
      ["Unit", (row) => row.unit],
      ["Donated quantity", (row) => formatQuantity(row.donated_quantity)],
      ["Received quantity", (row) => formatQuantity(row.received_quantity)],
      ["Difference", (row) => formatQuantity(row.difference)],
      ["Status", (row) => row.status],
    ],
    "volunteer-activity": [
      ["Volunteer", (row) => row.volunteer_name],
      ["Assigned pickups", (row) => row.assigned_pickups],
      ["Completed", (row) => row.completed_pickups],
      ["Pending / ongoing", (row) => row.pending_or_ongoing],
      ["Cancelled", (row) => row.cancelled_pickups],
    ],
  };
  return (configs[reportType] || []).map(([label, value]) => ({ label, value }));
}

function renderTable(reportType, rows) {
  const columns = getColumns(reportType);
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>{columns.map((column) => <th key={column.label}>{column.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${reportType}-${index}`}>
              {columns.map((column) => (
                <td key={column.label}>{column.value(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderSummary(summary) {
  if (!summary) return <div className="admin-empty">No summary records available.</div>;
  const cards = getSummaryRows(summary);
  return (
    <div className="admin-summary-grid">
      {cards.map(({ label, value }) => (
        <article key={label}>
          <strong>{formatQuantity(value)}</strong>
          <span>{label}</span>
        </article>
      ))}
    </div>
  );
}

function getSummaryRows(summary) {
  return [
    { label: "Total donations", value: summary.total_donations },
    { label: "Donated item types", value: summary.total_donated_item_types },
    { label: "Total donated quantity", value: summary.total_donated_quantity },
    { label: "Received donations", value: summary.total_received_donations },
    { label: "Received quantity", value: summary.total_received_quantity },
    { label: "Pending donations", value: summary.pending_donations },
    { label: "Collected donations", value: summary.collected_donations },
    { label: "Pickup transactions", value: summary.total_pickup_transactions },
    { label: "Receiving transactions", value: summary.total_receiving_transactions },
    { label: "Volunteers involved", value: summary.total_volunteers_involved },
  ];
}
