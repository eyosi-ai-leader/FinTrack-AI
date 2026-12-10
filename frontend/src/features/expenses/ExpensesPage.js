"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthLabel, monthRange } from "@/lib/format";
import { PAYMENT_METHODS, RECURRENCES, labelOf } from "@/lib/options";
import { deleteExpense, listCategories, listExpenses } from "@/services/expense.service";
import ExpenseFormModal from "./ExpenseFormModal";

function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </div>
  );
}

// How many days of the selected month have passed (used for the daily average)
function daysElapsed(year, month) {
  const now = new Date();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  if (year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth())) return 0;
  if (year === now.getFullYear() && month === now.getMonth()) return now.getDate();
  return daysInMonth;
}

export default function ExpensesPage() {
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState(null); // null = closed, { item } = open
  const [reloadKey, setReloadKey] = useState(0);

  // Categories are loaded once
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

  // Expenses of the selected month
  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      const { from, to } = monthRange(cursor.year, cursor.month);
      const result = await listExpenses(token, from, to);
      if (cancelled) return;

      if (result.ok) {
        setItems(result.data || []);
      } else if (result.status === 401 || result.status === 403) {
        logout();
        return;
      } else {
        setError(result.data?.message || "Could not load your expenses.");
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, cursor, reloadKey, logout]);

  function changeMonth(step) {
    setFilter("All");
    setCursor((c) => {
      const d = new Date(c.year, c.month + step, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    const result = await deleteExpense(item.id, token);
    if (result.ok) {
      setReloadKey((k) => k + 1);
    } else {
      setError(result.data?.message || "Could not delete this expense.");
    }
  }

  function handleSaved() {
    setModal(null);
    setReloadKey((k) => k + 1);
  }

  const stats = useMemo(() => {
    const total = items.reduce((sum, i) => sum + Number(i.amount), 0);
    const recurring = items
      .filter((i) => i.recurrence !== "NONE")
      .reduce((sum, i) => sum + Number(i.amount), 0);
    const recurringCount = items.filter((i) => i.recurrence !== "NONE").length;

    const groups = {};
    items.forEach((i) => {
      if (!groups[i.categoryName]) groups[i.categoryName] = { value: 0, color: i.categoryColor };
      groups[i.categoryName].value += Number(i.amount);
    });
    const byCategory = Object.entries(groups)
      .map(([name, g]) => ({ name, value: g.value, color: g.color }))
      .sort((a, b) => b.value - a.value);

    const days = daysElapsed(cursor.year, cursor.month);
    return {
      total,
      recurring,
      recurringCount,
      byCategory,
      top: byCategory[0],
      dailyAverage: days > 0 ? total / days : 0,
    };
  }, [items, cursor]);

  const visible = filter === "All" ? items : items.filter((i) => i.categoryName === filter);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Expenses</h1>
          <p className="mt-1 text-muted">Where your money goes, by category and payment method</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-line bg-card/80">
            <button onClick={() => changeMonth(-1)} aria-label="Previous month"
              className="px-3 py-2 text-muted transition hover:text-ink">◀</button>
            <span className="min-w-36 text-center text-sm">
              {monthLabel(cursor.year, cursor.month)}
            </span>
            <button onClick={() => changeMonth(1)} aria-label="Next month"
              className="px-3 py-2 text-muted transition hover:text-ink">▶</button>
          </div>
          <button onClick={() => setModal({ item: null })} disabled={categories.length === 0}
            className="rounded-lg bg-green px-5 py-2.5 text-sm font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            + Add expense
          </button>
        </div>
      </div>

      {error && <p className="mt-6 rounded-lg bg-red/15 p-3 text-sm text-red">{error}</p>}

      {/* Stat cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total spent" value={formatMoney(stats.total, currency)}
          sub={`${items.length} ${items.length === 1 ? "expense" : "expenses"} this month`} />
        <StatCard label="Largest category" value={stats.top ? stats.top.name : "—"}
          sub={stats.top && stats.total > 0
            ? `${formatMoney(stats.top.value, currency)} · ${Math.round((stats.top.value / stats.total) * 100)}% of spending`
            : "No spending yet"} />
        <StatCard label="Recurring bills" value={formatMoney(stats.recurring, currency)}
          sub={`${stats.recurringCount} ${stats.recurringCount === 1 ? "item" : "items"}`} />
        <StatCard label="Daily average" value={formatMoney(stats.dailyAverage, currency)}
          sub="total ÷ days so far" />
      </div>

      {/* By category */}
      {stats.byCategory.length > 0 && (
        <section className="mt-6 rounded-2xl border border-line bg-card/80 p-6 backdrop-blur">
          <h2 className="font-display text-lg font-semibold">Spending by category</h2>
          <div className="mt-4 space-y-3">
            {stats.byCategory.map((c) => {
              const pct = stats.total > 0 ? (c.value / stats.total) * 100 : 0;
              return (
                <div key={c.name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{c.name}</span>
                    <span className="font-mono text-muted">
                      {formatMoney(c.value, currency)} · {Math.round(pct)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-line">
                    <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: c.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Records */}
      <section className="mt-6 rounded-2xl border border-line bg-card/80 p-6 backdrop-blur">
        <h2 className="font-display text-lg font-semibold">Expense records</h2>

        {stats.byCategory.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {["All", ...stats.byCategory.map((c) => c.name)].map((name) => (
              <button key={name} onClick={() => setFilter(name)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  filter === name
                    ? "border-green bg-green/15 text-green"
                    : "border-line text-muted hover:text-ink"
                }`}>
                {name}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-muted">Loading…</p>
        ) : visible.length === 0 ? (
          <p className="mt-6 text-sm text-muted">
            No expenses recorded for {monthLabel(cursor.year, cursor.month)}. Click “+ Add expense”
            to add your first one.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                  <th className="pb-3 font-normal">Payment</th>
                  <th className="pb-3 font-normal">Amount</th>
                  <th className="pb-3 font-normal">Category</th>
                  <th className="pb-3 font-normal">Method</th>
                  <th className="pb-3 font-normal">Date</th>
                  <th className="pb-3 font-normal">Repeats</th>
                  <th className="pb-3 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id} className="border-t border-line">
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-lg text-xs font-semibold text-black/80"
                          style={{ background: item.categoryColor }}>
                          {item.title.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <p>{item.title}</p>
                          {item.notes && <p className="text-xs text-muted">{item.notes}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 font-mono">−{formatMoney(item.amount, currency)}</td>
                    <td className="py-3">
                      <span className="inline-flex items-center gap-2">
                        <i className="h-2 w-2 rounded-full" style={{ background: item.categoryColor }} />
                        {item.categoryName}
                      </span>
                    </td>
                    <td className="py-3 text-muted">{labelOf(PAYMENT_METHODS, item.paymentMethod)}</td>
                    <td className="py-3 text-muted">{formatDate(item.expenseDate)}</td>
                    <td className="py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${
                        item.recurrence === "NONE" ? "bg-soft text-muted" : "bg-amber/15 text-amber"
                      }`}>
                        {labelOf(RECURRENCES, item.recurrence)}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button onClick={() => setModal({ item })}
                        className="mr-3 text-muted transition hover:text-ink">Edit</button>
                      <button onClick={() => handleDelete(item)}
                        className="text-red transition hover:underline">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && (
        <ExpenseFormModal item={modal.item} categories={categories} token={token}
          onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
    </div>
  );
}