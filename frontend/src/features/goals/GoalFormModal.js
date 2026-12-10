"use client";

import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { createGoal, updateGoal } from "@/services/goal.service";

export const GOAL_ICONS = ["🎯", "🏠", "🚗", "💻", "📱", "✈️", "🎓", "💍", "🏥", "🛡️", "🎁", "💰"];

const LABEL_CLASS =
  "mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-muted";

// item = the goal being edited, or null when adding a new one
export default function GoalFormModal({ item, token, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: item?.name ?? "",
    icon: item?.icon ?? GOAL_ICONS[0],
    targetAmount: item ? String(item.targetAmount) : "",
    targetDate: item?.targetDate ?? "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function validate() {
    const found = {};
    if (!form.name.trim()) found.name = "Give your goal a name";
    const target = Number(form.targetAmount);
    if (!form.targetAmount || Number.isNaN(target) || target <= 0) {
      found.targetAmount = "Enter a target greater than 0";
    }
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      name: form.name.trim(),
      icon: form.icon,
      targetAmount: Number(form.targetAmount),
      targetDate: form.targetDate || null,
    };

    setSaving(true);
    const result = item
      ? await updateGoal(item.id, payload, token)
      : await createGoal(payload, token);
    setSaving(false);

    if (result.ok) {
      onSaved();
      return;
    }
    setErrors(result.data?.errors || {});
    setServerError(result.data?.message || "Something went wrong. Please try again.");
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-card p-6"
      >
        <div className="flex items-start justify-between">
          <h2 className="font-display text-xl font-semibold">{item ? "Edit goal" : "Add goal"}</h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-ink" aria-label="Close">
            ✕
          </button>
        </div>

        {serverError && <p className="rounded-lg bg-red/15 p-3 text-sm text-red">{serverError}</p>}

        <TextField label="Goal name" name="name" value={form.name} onChange={handleChange}
          error={errors.name} placeholder="Emergency fund, New laptop, Trip…" maxLength={100} />

        <div>
          <p className={LABEL_CLASS}>Icon</p>
          <div className="flex flex-wrap gap-2">
            {GOAL_ICONS.map((icon) => (
              <button key={icon} type="button"
                onClick={() => setForm((current) => ({ ...current, icon }))}
                className={`h-10 w-10 rounded-lg border text-lg transition ${
                  form.icon === icon ? "border-green bg-soft" : "border-line hover:bg-soft"
                }`}>
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TextField label="Target" name="targetAmount" type="number" step="0.01" min="0"
            value={form.targetAmount} onChange={handleChange} error={errors.targetAmount}
            placeholder="0.00" />
          <TextField label="Target date" name="targetDate" type="date" optional
            value={form.targetDate} onChange={handleChange} error={errors.targetDate} />
        </div>
        <p className="-mt-2 text-xs text-muted">
          With a date, we show how much to save each month. Add money after saving the goal.
        </p>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-line px-5 py-2.5 text-sm transition hover:bg-soft">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-green px-6 py-2.5 text-sm font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            {saving ? "Saving..." : item ? "Save changes" : "Add goal"}
          </button>
        </div>
      </form>
    </div>
  );
}