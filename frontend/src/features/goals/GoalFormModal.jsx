import { useEffect, useState } from "react";
import TextField from "@/components/forms/TextField";
import { createGoal, updateGoal } from "@/services/goal.service";

export const GOAL_ICONS = ["🎯", "🏠", "🚗", "💻", "📱", "✈️", "🎓", "💍", "🏥", "🛡️", "🎁", "💰"];

const LABEL_CLASS =
  "label-mono mb-1 d-block";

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
          <h2 className="font-display fs-5 fw-semibold">{item ? "Edit goal" : "Add goal"}</h2>
          <button type="button" onClick={onClose} className="text-body-secondary ft-hover-ink" aria-label="Close">
            ✕
          </button>
        </div>

        {serverError && <p className="alert alert-danger ft-text-sm mb-0">{serverError}</p>}

        <TextField label="Goal name" name="name" value={form.name} onChange={handleChange}
          error={errors.name} placeholder="Emergency fund, New laptop, Trip…" maxLength={100} />

        <div>
          <p className={LABEL_CLASS}>Icon</p>
          <div className="d-flex flex-wrap gap-2">
            {GOAL_ICONS.map((icon) => (
              <button key={icon} type="button"
                onClick={() => setForm((current) => ({ ...current, icon }))}
                className={`ft-h-10 ft-w-10 rounded-3 border fs-5 ft-transition ${
                  form.icon === icon ? "border-success bg-body-tertiary" : "ft-hover-soft"
                }`}>
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div className="row g-3">
          <TextField className="col-6" label="Target" name="targetAmount" type="number" step="0.01" min="0"
            value={form.targetAmount} onChange={handleChange} error={errors.targetAmount}
            placeholder="0.00" />
          <TextField className="col-6" label="Target date" name="targetDate" type="date" optional
            value={form.targetDate} onChange={handleChange} error={errors.targetDate} />
        </div>
        <p className="ft-mt-n2 ft-text-xs text-body-secondary">
          With a date, we show how much to save each month. Add money after saving the goal.
        </p>

        <div className="d-flex justify-content-end gap-3 pt-2">
          <button type="button" onClick={onClose}
            className="btn btn-outline-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="btn btn-success fw-semibold">
            {saving ? "Saving..." : item ? "Save changes" : "Add goal"}
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}