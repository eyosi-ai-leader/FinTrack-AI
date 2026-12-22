export default function TextField({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  optional = false,
  type = "text",
  className = "",
  ...props
}) {
  return (
    <div className={className}>
      <label
        htmlFor={name}
        className="label-mono mb-1 d-flex align-items-center justify-content-between"
      >
        <span>{label}</span>
        {optional && <span className="ft-normal-case ft-tracking-normal">Optional</span>}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        className={`form-control ${error ? "is-invalid" : ""}`}
        {...props}
      />

      {error ? (
        <div className="invalid-feedback d-block">{error}</div>
      ) : hint ? (
        <div className="form-text">{hint}</div>
      ) : null}
    </div>
  );
}