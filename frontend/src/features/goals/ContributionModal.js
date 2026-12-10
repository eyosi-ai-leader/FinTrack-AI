"use client";

import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { formatMoney } from "@/lib/format";
import { contributeToGoal } from "@/services/goal.service";

// goal = the goal receiving or losing money, mode = "add" or "withdraw"
export default function ContributionModal({ goal, mode, token, currency, onClose, onSaved }) {
  const withdraw = mode === "withdraw";
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const value = Number(amount);
    if (!amount || Number.isNaN(value) || value <= 0) {
      setError("Enter an amount greater than 0");
      return;
    }
    if (withdraw && value > Number(goal.savedAmount)) {
      setError("You cannot withdraw more than the amount saved");
      return;
    }

    setSaving(true);
    const result = await contributeToGoal(
      goal.id,
      { amount: value, withdraw },
      token
    );
    setSaving(false);

    if (result.ok) {
      onSaved();
      return;
    }
    setError(result.data?.errors?.amount || result.data?.message || "Something went wrong.");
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
            {withdraw ? "Withdraw from" : "Add money to"} {goal.name}
          </h2>
          <button type="button" onClick={onClose} className="text-muted hover:text-ink" aria-label="Close">
            ✕
          </button>
        </div>

        <p className="text-sm text-muted">
          {withdraw
            ? `${formatMoney(goal.savedAmount, currency)} saved so far.`
            : `${formatMoney(goal.remaining, currency)} left to reach ${formatMoney(goal.targetAmount, currency)}.`}
        </p>

        <TextField label="Amount" name="amount" type="number" step="0.01" min="0" autoFocus
          value={amount} error={error} placeholder="0.00"
          onChange={(e) => {
            setAmount(e.target.value);
            setError("");
          }} />

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-line px-5 py-2.5 text-sm transition hover:bg-soft">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-green px-6 py-2.5 text-sm font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            {saving ? "Saving..." : withdraw ? "Withdraw" : "Add money"}
          </button>
        </div>
      </form>
    </div>
  );
}