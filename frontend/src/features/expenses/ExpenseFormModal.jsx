import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { toDateString } from "@/lib/format";
import { PAYMENT_METHODS, RECURRENCES } from "@/lib/options";
import { createExpense, updateExpense } from "@/services/expense.service";

const SELECT_CLASS =
  "form-select";
const LABEL_CLASS =
  "label-mono mb-1 d-block";

// item = the expense being edited, or null when adding a new one
export default function ExpenseFormModal({ item, categories, token, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: item?.title ?? "",
    amount: item ? String(item.amount) : "",
    expenseDate: item?.expenseDate ?? toDateString(new Date()),
    categoryId: String(item?.categoryId ?? categories[0]?.id ?? ""),
    paymentMethod: item?.paymentMethod ?? "CASH",
    recurrence: item?.recurrence ?? "NONE",
    notes: item?.notes ?? "",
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

  // True when the chosen category is "Other"
  const isOtherCategory =
    categories.find((c) => String(c.id) === form.categoryId)?.name === "Other";

  function validate() {
    const found = {};
    if (!form.title.trim()) found.title = "Enter what you paid for";
    const amount = Number(form.amount);
    if (!form.amount || Number.isNaN(amount) || amount <= 0) {
      found.amount = "Enter an amount greater than 0";
    }
    if (!form.expenseDate) found.expenseDate = "Pick a date";
    if (!form.categoryId) found.categoryId = "Choose a category";
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      title: form.title.trim(),
      amount: Number(form.amount),
      expenseDate: form.expenseDate,
      categoryId: Number(form.categoryId),
      paymentMethod: form.paymentMethod,
      recurrence: form.recurrence,
      notes: form.notes.trim() || null,
    };

    setSaving(true);
    const result = item
      ? await updateExpense(item.id, payload, token)
      : await createExpense(payload, token);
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
            {item ? "Edit expense" : "Add expense"}
          </h2>
          <button type="button" onClick={onClose} className="text-body-secondary ft-hover-ink" aria-label="Close">
            ✕
          </button>
        </div>

        {serverError && (
          <p className="alert alert-danger ft-text-sm mb-0">{serverError}</p>
        )}

        <TextField label="What did you pay for?" name="title" value={form.title}
          onChange={handleChange} error={errors.title}
          placeholder="Groceries, Rent, Uber…" />

        <div className="row g-3">
          <TextField className="col-6" label="Amount" name="amount" type="number" step="0.01" min="0"
            value={form.amount} onChange={handleChange} error={errors.amount}
            placeholder="0.00" />
          <TextField className="col-6" label="Date" name="expenseDate" type="date"
            value={form.expenseDate} onChange={handleChange} error={errors.expenseDate} />
        </div>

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
          placeholder={isOtherCategory
            ? "What was this expense for? e.g. unexpected repair, gift"
            : form.paymentMethod === "OTHER"
              ? "e.g. cheque, crypto, paid by a friend"
              : "Anything to remember"}
          hint={isOtherCategory
            ? "You chose the Other category. Please say what it was for."
            : form.paymentMethod === "OTHER"
              ? "You chose Other. Please describe how you paid."
              : undefined} />

        <div className="d-flex justify-content-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="btn btn-outline-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="btn btn-success fw-semibold">
            {saving ? "Saving..." : item ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}