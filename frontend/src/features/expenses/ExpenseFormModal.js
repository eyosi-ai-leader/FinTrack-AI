"use client";

import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { toDateString } from "@/lib/format";
import { PAYMENT_METHODS, RECURRENCES } from "@/lib/options";
import { createExpense, updateExpense } from "@/services/expense.service";

const SELECT_CLASS =
  "w-full rounded-lg border border-line bg-soft px-4 py-3 text-sm outline-none transition focus:border-green";
const LABEL_CLASS =
  "mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-muted";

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
            {item ? "Edit expense" : "Add expense"}
          </h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-ink" aria-label="Close">
            ✕
          </button>
        </div>

        {serverError && (
          <p className="rounded-lg bg-red/15 p-3 text-sm text-red">{serverError}</p>
        )}

        <TextField label="What did you pay for?" name="title" value={form.title}
          onChange={handleChange} error={errors.title}
          placeholder="Groceries, Rent, Uber…" />

        <div className="grid grid-cols-2 gap-3">
          <TextField label="Amount" name="amount" type="number" step="0.01" min="0"
            value={form.amount} onChange={handleChange} error={errors.amount}
            placeholder="0.00" />
          <TextField label="Date" name="expenseDate" type="date"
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
          {errors.categoryId && <p className="mt-1.5 text-xs text-red">{errors.categoryId}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="paymentMethod" className={LABEL_CLASS}>Method</label>
            <select id="paymentMethod" name="paymentMethod" value={form.paymentMethod}
              onChange={handleChange} className={SELECT_CLASS}>
              {PAYMENT_METHODS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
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

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-line px-5 py-2.5 text-sm transition hover:bg-soft">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-green px-6 py-2.5 text-sm font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            {saving ? "Saving..." : item ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </div>
  );
}