"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney } from "@/lib/format";
import { deleteBudget, listBudgets } from "@/services/budget.service";
import { listCategories } from "@/services/expense.service";
import BudgetFormModal, { BUDGET_PERIODS } from "./BudgetFormModal";

const STATUS = {
  ON_TRACK: { label: "On track", tag: "bg-green/15 text-green", color: "var(--green)" },
  APPROACHING_LIMIT: { label: "Approaching limit", tag: "bg-amber/15 text-amber", color: "var(--amber)" },
  EXCEEDED: { label: "Exceeded", tag: "bg-red/15 text-red", color: "var(--red)" },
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

function Ring({ percent, color }) {
  const filled = Math.min(percent, 100);
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 42 42" className="h-24 w-24 -rotate-90">
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--line)" strokeWidth="4" />
        {filled > 0 && (
          <circle cx="21" cy="21" r="15.9155" fill="none" stroke={color} strokeWidth="4"
            strokeLinecap="round" strokeDasharray={`${filled} ${100 - filled}`} />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center font-mono text-sm font-semibold">
        {Math.round(percent)}%
      </div>
    </div>
  );
}

export default function BudgetsPage() {
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // null = closed, { item } = open
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    listCategories(token).then((result) => {
      if (cancelled) return;
      if (result.ok) setCategories(result.data || []);
      else if (result.status === 401 || result.status === 403) logout();
      else setError(result.data?.message || "Could not load categories.");
    });
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      const result = await listBudgets(token);
      if (cancelled) return;

      if (result.ok) {
        setBudgets(result.data || []);
      } else if (result.status === 401 || result.status === 403) {
        logout();
        return;
      } else {
        setError(result.data?.message || "Could not load your budgets.");
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey, logout]);

  async function handleDelete(item) {
    if (!window.confirm(`Delete the ${item.categoryName} budget?`)) return;
    const result = await deleteBudget(item.id, token);
    if (result.ok) {
      setReloadKey((k) => k + 1);
    } else {
      setError(result.data?.message || "Could not delete this budget.");
    }
  }

  function handleSaved() {
    setModal(null);
    setReloadKey((k) => k + 1);
  }

  // Most used budgets first
  const sorted = useMemo(
    () => [...budgets].sort((a, b) => Number(b.percentUsed) - Number(a.percentUsed)),
    [budgets]
  );
  const approaching = budgets.filter((b) => b.status === "APPROACHING_LIMIT").length;
  const exceeded = budgets.filter((b) => b.status === "EXCEEDED").length;

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Budgets</h1>
          <p className="mt-1 text-muted">One card per category, with an early warning before you overspend</p>
        </div>
        <button onClick={() => setModal({ item: null })} disabled={categories.length === 0}
          className="rounded-lg bg-green px-5 py-2.5 text-sm font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
          + Add budget
        </button>
      </div>

      {error && <p className="mt-6 rounded-lg bg-red/15 p-3 text-sm text-red">{error}</p>}

      {/* Summary */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Budgets" value={String(budgets.length)} sub="active budgets" />
        <StatCard label="Approaching limit" value={String(approaching)}
          sub={approaching === 1 ? "budget needs attention" : "budgets need attention"} />
        <StatCard label="Exceeded" value={String(exceeded)}
          sub={exceeded === 1 ? "budget is over its limit" : "budgets are over their limit"} />
      </div>

      {/* Cards */}
      {loading ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : budgets.length === 0 ? (
        <section className="mt-8 rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
          <p className="font-display text-lg font-semibold">No budgets yet</p>
          <p className="mt-2 text-sm text-muted">
            Set a limit for a category like Food or Transport. We compare it with your expenses
            and warn you before you go over.
          </p>
        </section>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((b) => {
            const st = STATUS[b.status] || STATUS.ON_TRACK;
            const left = Number(b.remaining);
            const periodLabel = BUDGET_PERIODS.find((p) => p.value === b.period)?.label || b.period;
            return (
              <div key={b.id} className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                    <i className="h-2.5 w-2.5 rounded-full" style={{ background: b.categoryColor }} />
                    {b.categoryName}
                  </h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${st.tag}`}>{st.label}</span>
                </div>

                <div className="mt-4 flex items-center gap-5">
                  <Ring percent={Number(b.percentUsed)} color={st.color} />
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">Spent</p>
                    <p className="font-display text-xl font-semibold">{formatMoney(b.spent, currency)}</p>
                    <p className="text-sm text-muted">
                      of {formatMoney(b.limitAmount, currency)} ·{" "}
                      {left >= 0
                        ? `${formatMoney(left, currency)} left`
                        : `${formatMoney(-left, currency)} over`}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs text-muted">
                  {periodLabel} · {formatDate(b.periodStart)} – {formatDate(b.periodEnd)} · warns at {b.alertThreshold}%
                </p>

                <div className="mt-3 flex justify-end gap-3 text-sm">
                  <button onClick={() => setModal({ item: b })}
                    className="text-muted transition hover:text-ink">Edit</button>
                  <button onClick={() => handleDelete(b)}
                    className="text-red transition hover:underline">Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <BudgetFormModal item={modal.item} categories={categories} token={token}
          onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
    </div>
  );
}