import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { toDateString } from "@/lib/format";
import { PAYMENT_METHODS, RECURRENCES } from "@/lib/options";
import { createIncome, updateIncome } from "@/services/income.service";

const SELECT_CLASS =
  "form-select";
const LABEL_CLASS =
  "label-mono mb-1 d-block";

// item = the income being edited, or null when adding a new one
export default function IncomeFormModal({ item, token, onClose, onSaved }) {
  const [form, setForm] = useState({
    source: item?.source ?? "",
    amount: item ? String(item.amount) : "",
    incomeDate: item?.incomeDate ?? toDateString(new Date()),
    paymentMethod: item?.paymentMethod ?? "BANK_TRANSFER",
    recurrence: item?.recurrence ?? "NONE",
    notes: item?.notes ?? "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  // Escape closes the window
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
    if (!form.source.trim()) found.source = "Enter where the money came from";
    const amount = Number(form.amount);
    if (!form.amount || Number.isNaN(amount) || amount <= 0) {
      found.amount = "Enter an amount greater than 0";
    }
    if (!form.incomeDate) found.incomeDate = "Pick a date";
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      source: form.source.trim(),
      amount: Number(form.amount),
      incomeDate: form.incomeDate,
      paymentMethod: form.paymentMethod,
      recurrence: form.recurrence,
      notes: form.notes.trim() || null,
    };

    setSaving(true);
    const result = item
      ? await updateIncome(item.id, payload, token)
      : await createIncome(payload, token);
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
            {item ? "Edit income" : "Add income"}
          </h2>
          <button type="button" onClick={onClose} className="text-body-secondary ft-hover-ink" aria-label="Close">
            ✕
          </button>
        </div>

        {serverError && (
          <p className="alert alert-danger ft-text-sm mb-0">{serverError}</p>
        )}

        <TextField label="Source" name="source" value={form.source}
          onChange={handleChange} error={errors.source}
          placeholder="Salary, Freelance, Rental…" />

        <div className="row g-3">
          <TextField className="col-6" label="Amount" name="amount" type="number" step="0.01" min="0"
            value={form.amount} onChange={handleChange} error={errors.amount}
            placeholder="0.00" />
          <TextField className="col-6" label="Date" name="incomeDate" type="date"
            value={form.incomeDate} onChange={handleChange} error={errors.incomeDate} />
        </div>

        <div className="row g-3">
          <div className="col-6">
            <label htmlFor="paymentMethod" className={LABEL_CLASS}>Method</label>
            <select id="paymentMethod" name="paymentMethod" value={form.paymentMethod}
              onChange={handleChange} className={SELECT_CLASS}>
              {PAYMENT_METHODS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div className="col-6">
            <label htmlFor="recurrence" className={LABEL_CLASS}>Repeats</label>
            <select id="recurrence" name="recurrence" value={form.recurrence}
              onChange={handleChange} className={SELECT_CLASS}>
              {RECURRENCES.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        <TextField label="Notes" name="notes" value={form.notes} optional
          onChange={handleChange} error={errors.notes}
          placeholder={form.paymentMethod === "OTHER"
            ? "e.g. cheque, crypto, gift, payment from a friend"
            : "Anything to remember"}
          hint={form.paymentMethod === "OTHER"
            ? "You chose Other. Please describe how you were paid."
            : undefined} />

        <div className="d-flex justify-content-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="btn btn-outline-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="btn btn-success fw-semibold">
            {saving ? "Saving..." : item ? "Save changes" : "Add income"}
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}