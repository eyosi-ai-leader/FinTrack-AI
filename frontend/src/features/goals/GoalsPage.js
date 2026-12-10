"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney } from "@/lib/format";
import { deleteGoal, listGoals } from "@/services/goal.service";
import ContributionModal from "./ContributionModal";
import GoalFormModal from "./GoalFormModal";

const STATUS = {
  IN_PROGRESS: { label: "In progress", tag: "bg-blue/15 text-blue", color: "var(--blue)" },
  COMPLETED: { label: "Completed", tag: "bg-green/15 text-green", color: "var(--green)" },
  OVERDUE: { label: "Overdue", tag: "bg-red/15 text-red", color: "var(--red)" },
};

function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </div>
  );
}

function ProgressBar({ percent, color }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-soft">
      <div className="h-full rounded-full transition-all"
        style={{ width: `${Math.min(percent, 100)}%`, background: color }} />
    </div>
  );
}

function deadlineText(g) {
  if (!g.targetDate) return "No deadline";
  if (g.status === "COMPLETED") return `Target date ${formatDate(g.targetDate)}`;
  if (g.daysLeft < 0) return `Was due ${formatDate(g.targetDate)}`;
  if (g.daysLeft === 0) return "Due today";
  return `${g.daysLeft} day${g.daysLeft === 1 ? "" : "s"} left · ${formatDate(g.targetDate)}`;
}

export default function GoalsPage() {
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // null = closed. { type: "form", item } or { type: "money", goal, mode }
  const [modal, setModal] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      const result = await listGoals(token);
      if (cancelled) return;

      if (result.ok) {
        setGoals(result.data || []);
      } else if (result.status === 401 || result.status === 403) {
        logout();
        return;
      } else {
        setError(result.data?.message || "Could not load your goals.");
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey, logout]);

  async function handleDelete(goal) {
    if (!window.confirm(`Delete the goal "${goal.name}" and its history?`)) return;
    const result = await deleteGoal(goal.id, token);
    if (result.ok) {
      setReloadKey((k) => k + 1);
    } else {
      setError(result.data?.message || "Could not delete this goal.");
    }
  }

  function handleSaved() {
    setModal(null);
    setReloadKey((k) => k + 1);
  }

  // Unfinished goals first, closest to done at the top; completed goals last
  const sorted = useMemo(
    () =>
      [...goals].sort((a, b) => {
        const aDone = a.status === "COMPLETED" ? 1 : 0;
        const bDone = b.status === "COMPLETED" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return Number(b.percentSaved) - Number(a.percentSaved);
      }),
    [goals]
  );

  const completed = goals.filter((g) => g.status === "COMPLETED").length;
  const totalSaved = goals.reduce((sum, g) => sum + Number(g.savedAmount), 0);
  const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount), 0);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Goals</h1>
          <p className="mt-1 text-muted">Save toward what matters and watch the progress grow</p>
        </div>
        <button onClick={() => setModal({ type: "form", item: null })}
          className="rounded-lg bg-green px-5 py-2.5 text-sm font-semibold text-on transition hover:opacity-90">
          + Add goal
        </button>
      </div>

      {error && <p className="mt-6 rounded-lg bg-red/15 p-3 text-sm text-red">{error}</p>}

      {/* Summary */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Goals" value={String(goals.length)} sub={`${completed} completed`} />
        <StatCard label="Saved" value={formatMoney(totalSaved, currency)}
          sub={`of ${formatMoney(totalTarget, currency)} in total`} />
        <StatCard label="Still to save"
          value={formatMoney(Math.max(totalTarget - totalSaved, 0), currency)}
          sub="across all goals" />
      </div>

      {/* Cards */}
      {loading ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : goals.length === 0 ? (
        <section className="mt-8 rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
          <p className="font-display text-lg font-semibold">No goals yet</p>
          <p className="mt-2 text-sm text-muted">
            Add something you are saving for, like an emergency fund or a laptop. Set a target
            date and we will tell you how much to save each month.
          </p>
        </section>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((g) => {
            const st = STATUS[g.status] || STATUS.IN_PROGRESS;
            const done = g.status === "COMPLETED";
            const hasSaved = Number(g.savedAmount) > 0;
            return (
              <div key={g.id} className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                    <span className="text-xl">{g.icon || "🎯"}</span>
                    {g.name}
                  </h2>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${st.tag}`}>{st.label}</span>
                </div>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <p className="font-display text-xl font-semibold">{formatMoney(g.savedAmount, currency)}</p>
                  <p className="font-mono text-sm text-muted">{Math.round(Number(g.percentSaved))}%</p>
                </div>
                <div className="mt-2">
                  <ProgressBar percent={Number(g.percentSaved)} color={st.color} />
                </div>
                <p className="mt-2 text-sm text-muted">
                  {done
                    ? `Target of ${formatMoney(g.targetAmount, currency)} reached 🎉`
                    : `${formatMoney(g.remaining, currency)} left of ${formatMoney(g.targetAmount, currency)}`}
                </p>

                <p className="mt-4 text-xs text-muted">{deadlineText(g)}</p>
                {g.monthlyNeeded != null && (
                  <p className="mt-1 text-xs text-muted">
                    Save about {formatMoney(g.monthlyNeeded, currency)} per month to finish on time
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div className="flex gap-2">
                    {!done && (
                      <button onClick={() => setModal({ type: "money", goal: g, mode: "add" })}
                        className="rounded-lg border border-line px-3 py-1.5 transition hover:bg-soft">
                        + Add
                      </button>
                    )}
                    {hasSaved && (
                      <button onClick={() => setModal({ type: "money", goal: g, mode: "withdraw" })}
                        className="rounded-lg border border-line px-3 py-1.5 transition hover:bg-soft">
                        − Withdraw
                      </button>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setModal({ type: "form", item: g })}
                      className="text-muted transition hover:text-ink">Edit</button>
                    <button onClick={() => handleDelete(g)}
                      className="text-red transition hover:underline">Delete</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal?.type === "form" && (
        <GoalFormModal item={modal.item} token={token}
          onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
      {modal?.type === "money" && (
        <ContributionModal goal={modal.goal} mode={modal.mode} token={token} currency={currency}
          onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
    </div>
  );
}