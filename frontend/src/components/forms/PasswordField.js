"use client";

import { useState } from "react";
import { getPasswordStrength } from "@/lib/validators";

const BAR_COLOR = ["bg-red", "bg-red", "bg-amber", "bg-green", "bg-green"];

export default function PasswordField({
  label,
  name,
  value,
  onChange,
  error,
  showStrength = false,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const strength = getPasswordStrength(value);
  const filled = Math.max(strength.score, 1);

  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-muted"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border bg-soft px-4 py-3 pr-16 text-sm outline-none transition placeholder:text-muted/60 focus:border-green ${
            error ? "border-red" : "border-line"
          }`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted transition hover:text-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>

      {showStrength && value && (
        <div className="mt-2">
          <div className="flex gap-1">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`h-1 flex-1 rounded-full ${
                  n <= filled ? BAR_COLOR[strength.score] : "bg-line"
                }`}
              />
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">Strength: {strength.label}</p>
        </div>
      )}

      {error && <p className="mt-1.5 text-xs text-red">{error}</p>}
    </div>
  );
}