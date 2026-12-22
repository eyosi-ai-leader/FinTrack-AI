import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { createBudget, updateBudget } from "@/services/budget.service";

export const BUDGET_PERIODS = [
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
];

const SELECT_CLASS =
  "form-select";
const LABEL_CLASS =
  "label-mono mb-1 d-block";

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
      role="dialog"
      aria-modal="true"
      className="modal d-block bg-black bg-opacity-50"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog modal-dialog-centered">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="modal-content gap-3 p-4"
      >
        <div className="d-flex align-items-start justify-content-between">
          <h2 className="font-display fs-5 fw-semibold">
            {item ? "Edit budget" : "Add budget"}
          </h2>
          <button type="button" onClick={onClose} className="text-body-secondary ft-hover-ink" aria-label="Close">
            ✕
          </button>
        </div>

        {serverError && (
          <p className="alert alert-danger ft-text-sm mb-0">{serverError}</p>
        )}

        <div>
          <label htmlFor="categoryId" className={LABEL_CLASS}>Category</label>
          <select id="categoryId" name="categoryId" value={form.categoryId}
            onChange={handleChange} className={SELECT_CLASS}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.categoryId && <p className="mt-1 ft-text-xs text-danger">{errors.categoryId}</p>}
        </div>

        <div className="row g-3">
          <TextField className="col-6" label="Limit" name="limitAmount" type="number" step="0.01" min="0"
            value={form.limitAmount} onChange={handleChange} error={errors.limitAmount}
            placeholder="0.00" />
          <div className="col-6">
            <label htmlFor="period" className={LABEL_CLASS}>Period</label>
            <select id="period" name="period" value={form.period}
              onChange={handleChange} className={SELECT_CLASS}>
              {BUDGET_PERIODS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {errors.period && <p className="mt-1 ft-text-xs text-danger">{errors.period}</p>}
          </div>
        </div>

        <TextField label="Warn me at (%)" name="alertThreshold" type="number" min="1" max="100"
          value={form.alertThreshold} onChange={handleChange} error={errors.alertThreshold}
          hint="You get an “Approaching limit” warning when spending reaches this share of the limit." />

        <div className="d-flex justify-content-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="btn btn-outline-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="btn btn-success fw-semibold">
            {saving ? "Saving..." : item ? "Save changes" : "Add budget"}
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}