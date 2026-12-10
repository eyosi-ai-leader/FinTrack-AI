"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthLabel, monthRange } from "@/lib/format";
import { PAYMENT_METHODS, RECURRENCES, labelOf } from "@/lib/options";
import { deleteIncome, listIncome } from "@/services/income.service";
import IncomeFormModal from "./IncomeFormModal";

const COLORS = ["var(--green)", "var(--blue)", "var(--purple)", "var(--amber)", "var(--red)"];

function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className="mt-2 font-display text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </div>
  );
}

export default function IncomePage() {
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState(null); // null = closed, { item } = open
  const [reloadKey, setReloadKey] = useState(0);

  // Loads the records of the selected month
  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      const { from, to } = monthRange(cursor.year, cursor.month);
      const result = await listIncome(token, from, to);
      if (cancelled) return;

      if (result.ok) {
        setItems(result.data || []);
      } else if (result.status === 401 || result.status === 403) {
        logout();
        return;
      } else {
        setError(result.data?.message || "Could not load your income.");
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
    if (!window.confirm(`Delete "${item.source}"?`)) return;
    const result = await deleteIncome(item.id, token);
    if (result.ok) {
      setReloadKey((k) => k + 1);
    } else {
      setError(result.data?.message || "Could not delete this record.");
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

    const totals = {};
    items.forEach((i) => {
      totals[i.source] = (totals[i.source] || 0) + Number(i.amount);
    });
    const bySource = Object.entries(totals).sort((a, b) => b[1] - a[1]);

    return { total, recurring, bySource, top: bySource[0] };
  }, [items]);

  const sources = useMemo(() => stats.bySource.map(([name]) => name), [stats]);
  const visible = filter === "All" ? items : items.filter((i) => i.source === filter);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Income</h1>
          <p className="mt-1 text-muted">Money received, by source and date</p>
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
          <button onClick={() => setModal({ item: null })}
            className="rounded-lg bg-green px-5 py-2.5 text-sm font-semibold text-on transition hover:opacity-90">
            + Add income
          </button>
        </div>
      </div>

      {error && <p className="mt-6 rounded-lg bg-red/15 p-3 text-sm text-red">{error}</p>}

      {/* Stat cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total income" value={formatMoney(stats.total, currency)}
          sub={`${items.length} ${items.length === 1 ? "record" : "records"} this month`} />
        <StatCard label="Recurring" value={formatMoney(stats.recurring, currency)}
          sub="from repeating sources" />
        <StatCard label="Top source" value={stats.top ? stats.top[0] : "—"}
          sub={stats.top && stats.total > 0
            ? `${Math.round((stats.top[1] / stats.total) * 100)}% of total income`
            : "No income yet"} />
        <StatCard label="Sources" value={String(stats.bySource.length)}
          sub="different sources this month" />
      </div>

      {/* By source */}
      {stats.bySource.length > 0 && (
        <section className="mt-6 rounded-2xl border border-line bg-card/80 p-6 backdrop-blur">
          <h2 className="font-display text-lg font-semibold">Income by source</h2>
          <div className="mt-4 space-y-3">
            {stats.bySource.map(([name, value], i) => {
              const pct = stats.total > 0 ? (value / stats.total) * 100 : 0;
              return (
                <div key={name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{name}</span>
                    <span className="font-mono text-muted">
                      {formatMoney(value, currency)} · {Math.round(pct)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-line">
                    <div className="h-2 rounded-full"
                      style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Records */}
      <section className="mt-6 rounded-2xl border border-line bg-card/80 p-6 backdrop-blur">
        <h2 className="font-display text-lg font-semibold">Income records</h2>

        {sources.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {["All", ...sources].map((name) => (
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
            No income recorded for {monthLabel(cursor.year, cursor.month)}. Click “+ Add income” to
            add your first record.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                  <th className="pb-3 font-normal">Source</th>
                  <th className="pb-3 font-normal">Amount</th>
                  <th className="pb-3 font-normal">Date</th>
                  <th className="pb-3 font-normal">Repeats</th>
                  <th className="pb-3 font-normal">Method</th>
                  <th className="pb-3 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id} className="border-t border-line">
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-green text-xs font-semibold text-on">
                          {item.source.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <p>{item.source}</p>
                          {item.notes && <p className="text-xs text-muted">{item.notes}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 font-mono text-green">+{formatMoney(item.amount, currency)}</td>
                    <td className="py-3 text-muted">{formatDate(item.incomeDate)}</td>
                    <td className="py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${
                        item.recurrence === "NONE" ? "bg-soft text-muted" : "bg-green/15 text-green"
                      }`}>
                        {labelOf(RECURRENCES, item.recurrence)}
                      </span>
                    </td>
                    <td className="py-3 text-muted">{labelOf(PAYMENT_METHODS, item.paymentMethod)}</td>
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
        <IncomeFormModal item={modal.item} token={token}
          onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
    </div>
  );
}