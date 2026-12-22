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
            {withdraw ? "Withdraw from" : "Add money to"} {goal.name}
          </h2>
          <button type="button" onClick={onClose} className="text-body-secondary ft-hover-ink" aria-label="Close">
            ✕
          </button>
        </div>

        <p className="ft-text-sm text-body-secondary">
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

        <div className="d-flex justify-content-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="btn btn-outline-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="btn btn-success fw-semibold">
            {saving ? "Saving..." : withdraw ? "Withdraw" : "Add money"}
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}