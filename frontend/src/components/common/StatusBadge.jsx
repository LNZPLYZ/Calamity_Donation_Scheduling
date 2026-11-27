export default function StatusBadge({ status }) {
  const statusClass = status
    ?.toLowerCase()
    .replace(/\s+/g, "-");

  return (
    <span className={`status-badge ${statusClass || "unknown"}`}>
      {status || "Unknown"}
    </span>
  );
}