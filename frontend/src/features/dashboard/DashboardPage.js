"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import MonthlyBars from "@/components/charts/MonthlyBars";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthLabel } from "@/lib/format";
import { getDashboard } from "@/services/report.service";

const BUDGET_STATUS = {
  APPROACHING_LIMIT: { label: "Approaching limit", tag: "bg-amber/15 text-amber", color: "var(--amber)" },
  EXCEEDED: { label: "Exceeded", tag: "bg-red/15 text-red", color: "var(--red)" },
};

// "+12% vs last month". goodWhenUp: for income up is good, for expenses up is bad.
function Change({ now, before, goodWhenUp }) {
  const a = Number(now);
  const b = Number(before);
  if (b === 0) return <span className="text-muted">No data last month</span>;
  const pct = ((a - b) / b) * 100;
  if (Math.abs(pct) < 0.5) return <span className="text-muted">Same as last month</span>;
  const up = pct > 0;
  const good = up === goodWhenUp;
  return (
    <span className={good ? "text-green" : "text-red"}>
      {up ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}% vs last month
    </span>
  );
}

function StatCard({ label, value, sub, valueClass = "" }) {
  return (
    <div className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">{label}</p>
      <p className={`mt-2 font-display text-2xl font-semibold ${valueClass}`}>{value}</p>
      <p className="mt-1 text-sm">{sub}</p>
    </div>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="rounded-2xl border border-line bg-card/80 p-5 backdrop-blur">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SeeAll({ href, children }) {
  return (
    <Link href={href} className="text-sm text-muted transition hover:text-ink">
      {children} →
    </Link>
  );
}

export default function DashboardPage() {
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function load() {
      const result = await getDashboard(token);
      if (cancelled) return;

      if (result.ok) {
        setData(result.data);
      } else if (result.status === 401 || result.status === 403) {
        logout();
        return;
      } else {
        setError(result.data?.message || "Could not load your dashboard.");
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const firstName = user?.fullName?.split(" ")[0] || "";

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            {data ? monthLabel(data.year, data.month - 1) : "Overview"}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold">Welcome back, {firstName}</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/income"
            className="rounded-lg border border-line px-4 py-2.5 text-sm transition hover:bg-soft">
            + Income
          </Link>
          <Link href="/expenses"
            className="rounded-lg bg-green px-4 py-2.5 text-sm font-semibold text-on transition hover:opacity-90">
            + Expense
          </Link>
        </div>
      </div>

      {error && <p className="mt-6 rounded-lg bg-red/15 p-3 text-sm text-red">{error}</p>}

      {loading ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : data ? (
        <>
          {/* Summary of this month */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Income" value={formatMoney(data.income, currency)} valueClass="text-green"
              sub={<Change now={data.income} before={data.previousIncome} goodWhenUp />} />
            <StatCard label="Expenses" value={formatMoney(data.expenses, currency)} valueClass="text-red"
              sub={<Change now={data.expenses} before={data.previousExpenses} goodWhenUp={false} />} />
            <StatCard label="Net this month" value={formatMoney(data.net, currency)}
              valueClass={Number(data.net) >= 0 ? "text-green" : "text-red"}
              sub={<span className="text-muted">Income minus expenses</span>} />
            <StatCard label="Savings rate"
              value={data.savingsRate == null ? "—" : `${Number(data.savingsRate).toFixed(1)}%`}
              sub={<span className="text-muted">
                {data.savingsRate == null ? "No income yet this month" : "of this month's income kept"}
              </span>} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            {/* Last 6 months */}
            <div className="lg:col-span-2">
              <Panel title="Last 6 months" action={<SeeAll href="/reports">Reports</SeeAll>}>
                <MonthlyBars months={data.months} currency={currency} />
              </Panel>
            </div>

            {/* Top categories */}
            <Panel title="Top spending">
              {data.topCategories.length === 0 ? (
                <p className="text-sm text-muted">No expenses yet this month.</p>
              ) : (
                <ul className="space-y-3">
                  {data.topCategories.map((c) => (
                    <li key={c.name}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                          <span className="truncate">{c.name}</span>
                        </span>
                        <span className="shrink-0">{formatMoney(c.total, currency)}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-soft">
                        <div className="h-full rounded-full"
                          style={{ width: `${Math.min(Number(c.percent), 100)}%`, background: c.color }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            {/* Recent activity */}
            <div className="lg:col-span-1">
              <Panel title="Recent activity">
                {data.recent.length === 0 ? (
                  <p className="text-sm text-muted">Nothing yet. Add your first income or expense.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {data.recent.map((r, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <i className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: r.color || "var(--green)" }} />
                          <span className="min-w-0">
                            <span className="block truncate">{r.title}</span>
                            <span className="block text-xs text-muted">{formatDate(r.date)}</span>
                          </span>
                        </span>
                        <span className={`shrink-0 font-semibold ${r.type === "INCOME" ? "text-green" : "text-red"}`}>
                          {r.type === "INCOME" ? "+" : "−"}{formatMoney(r.amount, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>

            {/* Budgets */}
            <Panel title="Budgets" action={<SeeAll href="/budgets">All budgets</SeeAll>}>
              {data.budgetCount === 0 ? (
                <p className="text-sm text-muted">No budgets yet. Set one to get early warnings.</p>
              ) : data.budgetAlerts.length === 0 ? (
                <p className="text-sm text-green">All {data.budgetCount} budgets are on track 👍</p>
              ) : (
                <ul className="space-y-4">
                  {data.budgetAlerts.map((b) => {
                    const st = BUDGET_STATUS[b.status];
                    return (
                      <li key={b.id}>
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="flex min-w-0 items-center gap-2">
                            <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: b.categoryColor }} />
                            <span className="truncate">{b.categoryName}</span>
                          </span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${st.tag}`}>{st.label}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-soft">
                          <div className="h-full rounded-full"
                            style={{ width: `${Math.min(Number(b.percentUsed), 100)}%`, background: st.color }} />
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {formatMoney(b.spent, currency)} of {formatMoney(b.limitAmount, currency)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            {/* Goals */}
            <Panel title="Goals" action={<SeeAll href="/goals">All goals</SeeAll>}>
              {data.goalCount === 0 ? (
                <p className="text-sm text-muted">No goals yet. Add something to save for.</p>
              ) : (
                <>
                  <p className="text-sm text-muted">
                    {formatMoney(data.goalsSaved, currency)} saved of {formatMoney(data.goalsTarget, currency)} ·{" "}
                    {data.goalsCompleted} of {data.goalCount} completed
                  </p>
                  {data.topGoals.length > 0 && (
                    <ul className="mt-4 space-y-4">
                      {data.topGoals.map((g) => (
                        <li key={g.id}>
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="truncate">{g.icon || "🎯"} {g.name}</span>
                            <span className="shrink-0 font-mono text-xs text-muted">
                              {Math.round(Number(g.percentSaved))}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-soft">
                            <div className="h-full rounded-full"
                              style={{
                                width: `${Math.min(Number(g.percentSaved), 100)}%`,
                                background: g.status === "OVERDUE" ? "var(--red)" : "var(--blue)",
                              }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </Panel>
          </div>
        </>
      ) : null}
    </div>
  );
}