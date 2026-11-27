export default function StatusFilter({
  value,
  onChange,
  options,
}) {
  return (
    <select
      className="reusable-status-filter"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}