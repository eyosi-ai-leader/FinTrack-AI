"use client";

import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { createBudget, updateBudget } from "@/services/budget.service";

export const BUDGET_PERIODS = [
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
];

const SELECT_CLASS =
  "w-full rounded-lg border border-line bg-soft px-4 py-3 text-sm outline-none transition focus:border-green";
const LABEL_CLASS =
  "mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-muted";

// item = the budget being edited, or null when adding a new one
export default function BudgetFormModal({ item, categories, token, onClose, onSaved }) {
  const [form, setForm] = useState({
    categoryId: String(item?.categoryId ?? categories[0]?.id ?? ""),
    limitAmount: item ? String(item.limitAmount) : "",
    period: item?.period ?? "MONTHLY",
    alertThreshold: String(item?.alertThreshold ?? 80),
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
    if (!form.categoryId) found.categoryId = "Choose a category";
    const limit = Number(form.limitAmount);
    if (!form.limitAmount || Number.isNaN(limit) || limit <= 0) {
      found.limitAmount = "Enter a limit greater than 0";
    }
    const alert = Number(form.alertThreshold);
    if (!Number.isInteger(alert) || alert < 1 || alert > 100) {
      found.alertThreshold = "Enter a whole number from 1 to 100";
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
      categoryId: Number(form.categoryId),
      limitAmount: Number(form.limitAmount),
      period: form.period,
      alertThreshold: Number(form.alertThreshold),
    };

    setSaving(true);
    const result = item
      ? await updateBudget(item.id, payload, token)
      : await createBudget(payload, token);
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
          <h2 className="font-display text-xl font-semibold">
            {item ? "Edit budget" : "Add budget"}
          </h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-ink" aria-label="Close">
            ✕
          </button>
        </div>

        {serverError && (
          <p className="rounded-lg bg-red/15 p-3 text-sm text-red">{serverError}</p>
        )}

        <div>
          <label htmlFor="categoryId" className={LABEL_CLASS}>Category</label>
          <select id="categoryId" name="categoryId" value={form.categoryId}
            onChange={handleChange} className={SELECT_CLASS}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.categoryId && <p className="mt-1.5 text-xs text-red">{errors.categoryId}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TextField label="Limit" name="limitAmount" type="number" step="0.01" min="0"
            value={form.limitAmount} onChange={handleChange} error={errors.limitAmount}
            placeholder="0.00" />
          <div>
            <label htmlFor="period" className={LABEL_CLASS}>Period</label>
            <select id="period" name="period" value={form.period}
              onChange={handleChange} className={SELECT_CLASS}>
              {BUDGET_PERIODS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {errors.period && <p className="mt-1.5 text-xs text-red">{errors.period}</p>}
          </div>
        </div>

        <TextField label="Warn me at (%)" name="alertThreshold" type="number" min="1" max="100"
          value={form.alertThreshold} onChange={handleChange} error={errors.alertThreshold}
          hint="You get an “Approaching limit” warning when spending reaches this share of the limit." />

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-line px-5 py-2.5 text-sm transition hover:bg-soft">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-green px-6 py-2.5 text-sm font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            {saving ? "Saving..." : item ? "Save changes" : "Add budget"}
          </button>
        </div>
      </form>
    </div>
  );
}