"use client";

import { useEffect, useState } from "react";
import MonthlyBars from "@/components/charts/MonthlyBars";
import TextField from "@/components/forms/TextField";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthRange, toDateString } from "@/lib/format";
import { getReport } from "@/services/report.service";

const PAYMENT_LABELS = {
  CASH: "Cash",
  CARD: "Card",
  BANK_TRANSFER: "Bank transfer",
  MOBILE_MONEY: "Mobile money",
  OTHER: "Other",
};

const PRESETS = [
  { key: "this-month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "last-3", label: "Last 3 months" },
  { key: "this-year", label: "This year" },
  { key: "custom", label: "Custom" },
];

// Turns a preset name into { from, to }
function rangeFor(key) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (key === "last-month") return monthRange(y, m - 1);
  if (key === "last-3") return { from: monthRange(y, m - 2).from, to: monthRange(y, m).to };
  if (key === "this-year") return { from: toDateString(new Date(y, 0, 1)), to: toDateString(new Date(y, 11, 31)) };
  return monthRange(y, m);
}

function StatCard({ label, value, sub, valueClass = "" }) {
  return (
    <div className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className={`mt-2 font-display text-2xl font-semibold ${valueClass}`}>{value}</p>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

// A list of rows with a colored bar showing each share of the total
function ShareList({ rows, currency, empty }) {
  if (rows.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
              <span className="truncate">{r.name}</span>
            </span>
            <span className="shrink-0">
              {formatMoney(r.total, currency)}{" "}
              <span className="font-mono text-xs text-muted">{Number(r.percent).toFixed(1)}%</span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-soft">
            <div className="h-full rounded-full" style={{ width: `${Math.min(Number(r.percent), 100)}%`, background: r.color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function ReportsPage() {
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [preset, setPreset] = useState("this-month");
  const [range, setRange] = useState(() => rangeFor("this-month"));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function choosePreset(key) {
    setPreset(key);
    if (key !== "custom") setRange(rangeFor(key));
  }

  useEffect(() => {
    if (!token) return;
    if (!range.from || !range.to || range.to < range.from) {
      setError("Choose a valid date range (the end date must not be before the start date).");
      return;
    }
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      const result = await getReport(range.from, range.to, token);
      if (cancelled) return;

      if (result.ok) {
        setReport(result.data);
      } else if (result.status === 401 || result.status === 403) {
        logout();
        return;
      } else {
        setError(result.data?.message || "Could not load the report.");
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, range, logout]);

  const net = Number(report?.net ?? 0);
  const hasData = report && (Number(report.totalIncome) > 0 || Number(report.totalExpenses) > 0);

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="font-display text-3xl font-semibold">Reports</h1>
        <p className="mt-1 text-muted">See where your money came from and where it went</p>
      </div>

      {/* Date range */}
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.key} onClick={() => choosePreset(p.key)}
              className={`rounded-lg border px-3.5 py-2 text-sm transition ${
                preset === p.key ? "border-green bg-soft font-semibold" : "border-line hover:bg-soft"
              }`}>
              {p.label}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className="flex items-end gap-3">
            <TextField label="From" name="from" type="date" value={range.from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
            <TextField label="To" name="to" type="date" value={range.to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
          </div>
        )}
      </div>
      <p className="mt-3 text-sm text-muted">
        {formatDate(range.from)} – {formatDate(range.to)}
      </p>

      {error && <p className="mt-6 rounded-lg bg-red/15 p-3 text-sm text-red">{error}</p>}

      {loading && !report ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : report ? (
        <div className={loading ? "opacity-60 transition" : "transition"}>
          {/* Summary */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Income" value={formatMoney(report.totalIncome, currency)}
              sub={`${report.incomeBySource.length} source${report.incomeBySource.length === 1 ? "" : "s"}`}
              valueClass="text-green" />
            <StatCard label="Expenses" value={formatMoney(report.totalExpenses, currency)}
              sub={`about ${formatMoney(report.averageDailySpend, currency)} per day`}
              valueClass="text-red" />
            <StatCard label="Net" value={formatMoney(report.net, currency)}
              sub={net >= 0 ? "You kept more than you spent" : "You spent more than you earned"}
              valueClass={net >= 0 ? "text-green" : "text-red"} />
            <StatCard label="Savings rate"
              value={report.savingsRate == null ? "—" : `${Number(report.savingsRate).toFixed(1)}%`}
              sub={report.savingsRate == null ? "No income in this period" : "of your income was kept"} />
          </div>

          {!hasData ? (
            <section className="mt-6 rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
              <p className="font-display text-lg font-semibold">Nothing to report for this period</p>
              <p className="mt-2 text-sm text-muted">
                Add income and expenses, or pick a different date range.
              </p>
            </section>
          ) : (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="lg:col-span-2">
                <Panel title="Income vs expenses by month">
                  <MonthlyBars months={report.months} currency={currency} />
                </Panel>
              </div>

              <Panel title="Where your money went">
                <ShareList rows={report.expensesByCategory} currency={currency}
                  empty="No expenses in this period." />
              </Panel>

              <Panel title="Where your income came from">
                <ShareList
                  rows={report.incomeBySource.map((s) => ({ ...s, color: "var(--green)" }))}
                  currency={currency} empty="No income in this period." />
              </Panel>

              <Panel title="How you paid">
                <ShareList
                  rows={report.paymentMethods.map((p) => ({
                    name: PAYMENT_LABELS[p.method] || p.method,
                    total: p.total,
                    percent: p.percent,
                    color: "var(--blue)",
                  }))}
                  currency={currency} empty="No expenses in this period." />
              </Panel>

              <Panel title="Biggest expense">
                {report.biggestExpense ? (
                  <div>
                    <p className="font-display text-2xl font-semibold text-red">
                      {formatMoney(report.biggestExpense.amount, currency)}
                    </p>
                    <p className="mt-1">{report.biggestExpense.title}</p>
                    <p className="text-sm text-muted">{formatDate(report.biggestExpense.date)}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted">No expenses in this period.</p>
                )}
              </Panel>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}