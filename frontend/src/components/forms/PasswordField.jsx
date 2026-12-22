import { useState } from "react";
import { getPasswordStrength } from "@/lib/validators";

const BAR_COLOR = ["bg-danger", "bg-danger", "bg-warning", "bg-success", "bg-success"];

export default function PasswordField({
  label,
  name,
  value,
  onChange,
  error,
  showStrength = false,
  className = "",
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const strength = getPasswordStrength(value);
  const filled = Math.max(strength.score, 1);

  return (
    <div className={className}>
      <label
        htmlFor={name}
        className="label-mono mb-1 d-block"
      >
        {label}
      </label>

      <div className="position-relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          className={`form-control pe-5 ${error ? "is-invalid" : ""}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="position-absolute end-0 me-2 top-50 translate-middle-y ft-text-xs text-body-secondary ft-transition ft-hover-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>

      {showStrength && value && (
        <div className="mt-2">
          <div className="d-flex gap-1">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`ft-h-1 flex-fill rounded-pill ${
                  n <= filled ? BAR_COLOR[strength.score] : "ft-bg-line"
                }`}
              />
            ))}
          </div>
          <p className="mt-1 ft-text-xs text-body-secondary">Strength: {strength.label}</p>
        </div>
      )}

      {error && <p className="mt-1 ft-text-xs text-danger">{error}</p>}
    </div>
  );
}