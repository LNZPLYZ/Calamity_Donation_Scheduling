import SearchableSelect from "./SearchableSelect.jsx";

export default function StatusFilter({
  value,
  onChange,
  options,
}) {
  return (
    <SearchableSelect
      className="reusable-status-filter"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      options={options}
      clearable={false}
    />
  );
}