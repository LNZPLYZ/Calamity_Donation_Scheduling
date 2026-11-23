export default function InputField({
  id,
  name,
  label,
  error,
  className = '',
  ...inputProps
}) {
  const inputId = id || name;

  return (
    <div className="input-field">
      {label && <label htmlFor={inputId}>{label}</label>}
      <input
        className={className}
        id={inputId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...inputProps}
      />
      {error && (
        <span className="field-error" id={`${inputId}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}
