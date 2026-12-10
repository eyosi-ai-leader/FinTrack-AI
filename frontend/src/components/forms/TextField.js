export default function TextField({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  optional = false,
  type = "text",
  ...props
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-muted"
      >
        <span>{label}</span>
        {optional && <span className="normal-case tracking-normal">Optional</span>}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border bg-soft px-4 py-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-green ${
          error ? "border-red" : "border-line"
        }`}
        {...props}
      />

      {error ? (
        <p className="mt-1.5 text-xs text-red">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}