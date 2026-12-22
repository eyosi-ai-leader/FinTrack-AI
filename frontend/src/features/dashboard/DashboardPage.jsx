import { usePageTitle } from "@/hooks/usePageTitle";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthLabel } from "@/lib/format";
import { getDashboard } from "@/services/report.service";
import { askCopilot } from "@/lib/aiApi";
import {
  Donut,
  EXPENSE_COLOR,
  INCOME_COLOR,
  Sparkline,
  TrendChart,
  formatCompact,
} from "./DashboardCharts";
import "./dashboard.css";

const BUDGET_STATUS = {
  APPROACHING_LIMIT: { label: "Approaching limit", tag: "warn", color: "var(--amber)" },
  EXCEEDED: { label: "Exceeded", tag: "bad", color: "var(--red)" },
};

const BRIEF_PROMPT =
  "Write my daily finance brief: two short sentences, under 45 words, plain text with no markdown and no greeting. Mention my most important number and the one thing I should watch.";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// Opens the copilot drawer and sends this question
function askAI(message) {
  window.dispatchEvent(new CustomEvent("copilot:ask", { detail: { message } }));
}

// Tag like "▲ 12%" comparing this month with last month.
// goodWhenUp: income up is good, expenses up is bad.
function changeTag(now, before, goodWhenUp) {
  const a = Number(now);
  const b = Number(before);
  if (b === 0) return { text: a > 0 ? "New" : "—", cls: "flat" };
  const pct = ((a - b) / b) * 100;
  if (Math.abs(pct) < 0.5) return { text: "No change", cls: "flat" };
  const up = pct > 0;
  return { text: `${up ? "▲" : "▼"} ${Math.abs(pct).toFixed(0)}%`, cls: up === goodWhenUp ? "" : "bad" };
}

// One plain-language summary of this month, built from the real numbers (used until the AI brief arrives).
function buildSummary(data, currency) {
  if (data.savingsRate == null) {
    return "No income recorded yet this month. Add your first income to see how much you keep.";
  }
  const parts = [];
  const rate = Number(data.savingsRate);
  if (rate >= 0) {
    parts.push(`You kept ${rate.toFixed(1)}% of this month's income.`);
  } else {
    parts.push(`You spent ${formatMoney(Math.abs(Number(data.net)), currency)} more than you earned this month.`);
  }
  const before = Number(data.previousExpenses);
  if (before > 0) {
    const pct = ((Number(data.expenses) - before) / before) * 100;
    if (Math.abs(pct) >= 0.5) {
      parts.push(`Spending is ${Math.abs(pct).toFixed(0)}% ${pct > 0 ? "higher" : "lower"} than last month.`);
    }
  }
  const alerts = data.budgetAlerts?.length || 0;
  if (alerts > 0) {
    parts.push(`${alerts} ${alerts === 1 ? "budget needs" : "budgets need"} your attention.`);
  }
  return parts.join(" ");
}

// Reveals text a few letters at a time (the "typing" look from the design)
function useTyped(text) {
  const [out, setOut] = useState("");

  useEffect(() => {
    if (!text) {
      setOut("");
      return;
    }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setOut(text);
      return;
    }
    let i = 0;
    const step = Math.max(1, Math.ceil(text.length / 110));
    const timer = setInterval(() => {
      i += step;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [text]);

  return out;
}

/* ---------------- Small building blocks ---------------- */

function StatCard({ label, tag, value, valueClass = "", sub, spark, sparkColor }) {
  return (
    <div className="db-card">
      <div className="db-stat-top">
        <span className="label-mono">{label}</span>
        {tag && <span className={`db-tag ${tag.cls}`}>{tag.text}</span>}
      </div>
      <p className={`db-value ${valueClass}`} title={value}>{value}</p>
      <p className="db-muted">{sub}</p>
      <Sparkline values={spark} color={sparkColor} />
    </div>
  );
}

function Card({ title, link, className = "", children }) {
  return (
    <section className={`db-card ${className}`}>
      <div className="db-card-head">
        <h2 className="db-card-title">{title}</h2>
        {link}
      </div>
      {children}
    </section>
  );
}

function SeeAll({ to, children }) {
  return (
    <Link to={to} className="db-link">
      {children} →
    </Link>
  );
}

function Empty({ icon, text, to, cta }) {
  return (
    <div className="db-empty">
      <span className="db-empty-icon">{icon}</span>
      <p>{text}</p>
      {to && <Link to={to}>{cta}</Link>}
    </div>
  );
}

function Skeleton() {
  return (
    <>
      <div className="db-skel" style={{ height: 150, marginBottom: 16 }} />
      <div className="db-stats">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="db-skel" style={{ height: 156 }} />
        ))}
      </div>
      <div className="db-grid">
        <div className="db-c8 db-skel" style={{ height: 340 }} />
        <div className="db-c4 db-skel" style={{ height: 340 }} />
      </div>
    </>
  );
}

/* ---------------- Page ---------------- */

export default function DashboardPage() {
  usePageTitle("Dashboard");
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";
  const userId = user?.id ?? "me";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiBrief, setAiBrief] = useState("");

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

  // AI daily brief: asked once per day (and again only if your numbers change), then saved in the browser
  useEffect(() => {
    if (!data || !token) return;
    const key = `fintrack_brief_${userId}_${new Date().toISOString().slice(0, 10)}_${Math.round(
      Number(data.income)
    )}_${Math.round(Number(data.expenses))}`;

    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        setAiBrief(saved);
        return;
      }
      // remove older saved briefs
      Object.keys(localStorage)
        .filter((k) => k.startsWith("fintrack_brief_") && k !== key)
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      // storage blocked: just ask every time
    }

    let cancelled = false;
    askCopilot({ message: BRIEF_PROMPT, history: [], token }).then((result) => {
      if (cancelled || !result.ok) return; // on failure keep the built-in summary
      const text = result.reply.replace(/\*\*/g, "").trim();
      setAiBrief(text);
      try {
        localStorage.setItem(key, text);
      } catch {
        // ignore
      }
    });
    return () => {
      cancelled = true;
    };
  }, [data, token, userId]);

  const briefText = data ? aiBrief || buildSummary(data, currency) : "";
  const typedBrief = useTyped(briefText);

  const firstName = user?.fullName?.split(" ")[0] || "";
  const topCategory = data?.topCategories?.[0]?.name;
  const briefChips = [
    topCategory ? `Why is ${topCategory} my biggest expense?` : "Where does my money go?",
    "How can I save more?",
    "Forecast end of month",
  ];

  // Numbers for the sparklines and the donut
  let stats = null;
  if (data) {
    const months = data.months || [];
    const net = Number(data.net);
    const prevIncome = Number(data.previousIncome);
    const prevNet = prevIncome - Number(data.previousExpenses);
    const rate = data.savingsRate == null ? null : Number(data.savingsRate);
    const prevRate = prevIncome > 0 ? (prevNet / prevIncome) * 100 : null;

    let rateTag = null;
    if (rate != null && prevRate != null) {
      const diff = rate - prevRate;
      rateTag =
        Math.abs(diff) < 0.05
          ? { text: "No change", cls: "flat" }
          : { text: `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff).toFixed(1)} pts`, cls: diff > 0 ? "" : "bad" };
    }

    const topTotal = data.topCategories.reduce((sum, c) => sum + Number(c.total), 0);
    const other = Math.max(0, Number(data.expenses) - topTotal);
    const slices = data.topCategories.map((c) => ({ name: c.name, value: Number(c.total), color: c.color }));
    if (other > Number(data.expenses) * 0.01) {
      slices.push({ name: "Other", value: other, color: "var(--muted)" });
    }

    stats = {
      incomeSpark: months.map((m) => m.income),
      expenseSpark: months.map((m) => m.expenses),
      netSpark: months.map((m) => Number(m.income) - Number(m.expenses)),
      rateSpark: months.map((m) =>
        Number(m.income) > 0 ? ((Number(m.income) - Number(m.expenses)) / Number(m.income)) * 100 : 0
      ),
      net,
      rate,
      rateTag,
      slices,
      other,
      goalsPercent:
        Number(data.goalsTarget) > 0 ? (Number(data.goalsSaved) / Number(data.goalsTarget)) * 100 : 0,
    };
  }

  return (
    <div className="db">
      {/* Header */}
      <div className="db-head">
        <div>
          <h1 className="db-title">
            {greeting()}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="db-sub">
            Your finances at a glance{data ? ` — ${monthLabel(data.year, data.month - 1)}` : ""}
          </p>
        </div>
        <div className="db-actions">
          <button type="button" className="db-btn" onClick={() => askAI("Summarize my finances this month for me")}>
            ✦ Ask AI
          </button>
          <Link to="/income" className="db-btn">+ Income</Link>
          <Link to="/expenses" className="db-btn primary">+ Expense</Link>
        </div>
      </div>

      {error && <p className="alert alert-danger ft-text-sm mb-3">{error}</p>}

      {loading ? (
        <Skeleton />
      ) : data ? (
        <>
          {/* AI daily brief */}
          <section className="db-hero" aria-label="Daily brief">
            <div className="db-hero-top">
              <span className="db-ai-ic" aria-hidden="true">✦</span>
              <span className="label-mono">
                {aiBrief ? "AI daily brief · from your income, expenses & budgets" : "Daily brief"}
              </span>
            </div>
            <p className="db-brief">
              {/* the hidden copy keeps the card height steady while the text types in */}
              <span className="db-brief-ghost">{briefText}</span>
              <span className="db-brief-live">
                {typedBrief}
                {typedBrief.length < briefText.length && <i className="db-cursor" />}
              </span>
            </p>
            <div className="db-chips">
              {briefChips.map((c) => (
                <button key={c} type="button" className="db-chip" onClick={() => askAI(c)}>
                  {c}
                </button>
              ))}
            </div>
          </section>

          {/* Four numbers */}
          <div className="db-stats">
            <StatCard
              label="Income"
              tag={changeTag(data.income, data.previousIncome, true)}
              value={formatMoney(data.income, currency)}
              sub={`Last month ${formatMoney(data.previousIncome, currency)}`}
              spark={stats.incomeSpark}
              sparkColor={INCOME_COLOR}
            />
            <StatCard
              label="Expenses"
              tag={changeTag(data.expenses, data.previousExpenses, false)}
              value={formatMoney(data.expenses, currency)}
              sub={`Last month ${formatMoney(data.previousExpenses, currency)}`}
              spark={stats.expenseSpark}
              sparkColor={EXPENSE_COLOR}
            />
            <StatCard
              label="Net this month"
              tag={
                stats.net > 0
                  ? { text: "Surplus", cls: "" }
                  : stats.net < 0
                  ? { text: "Deficit", cls: "bad" }
                  : { text: "Even", cls: "flat" }
              }
              value={formatMoney(data.net, currency)}
              valueClass={stats.net > 0 ? "pos" : stats.net < 0 ? "neg" : ""}
              sub="Income minus expenses"
              spark={stats.netSpark}
              sparkColor={stats.net < 0 ? "var(--red)" : "var(--green)"}
            />
            <StatCard
              label="Savings rate"
              tag={stats.rateTag}
              value={stats.rate == null ? "—" : `${stats.rate.toFixed(1)}%`}
              sub={stats.rate == null ? "No income yet this month" : "of this month's income kept"}
              spark={stats.rateSpark}
              sparkColor="var(--purple)"
            />
          </div>

          {/* Trend + where the money goes */}
          <div className="db-grid">
            <Card
              title="Income vs expenses"
              className="db-c8"
              link={<SeeAll to="/reports">Reports</SeeAll>}
            >
              <div className="db-legend mb-3">
                <span><i style={{ background: INCOME_COLOR }} />Income</span>
                <span><i style={{ background: EXPENSE_COLOR }} />Expenses</span>
                <span>Last {data.months.length} months</span>
              </div>
              <TrendChart months={data.months} currency={currency} />
            </Card>

            <Card title="Where your money goes" className="db-c4">
              {data.topCategories.length === 0 ? (
                <Empty icon="◔" text="No expenses yet this month." to="/expenses" cta="Add an expense" />
              ) : (
                <>
                  <Donut
                    slices={stats.slices}
                    centerTop={formatCompact(data.expenses, currency)}
                    centerBottom="spent"
                  />
                  <ul className="db-list" style={{ gap: 12 }}>
                    {data.topCategories.map((c) => (
                      <li key={c.name} className="db-row">
                        <span className="db-row-name">
                          <i className="db-swatch" style={{ background: c.color }} />
                          <span>{c.name}</span>
                        </span>
                        <span className="d-flex align-items-center gap-2">
                          <span className="db-amount">{formatMoney(c.total, currency)}</span>
                          <span className="db-pct">{Math.round(Number(c.percent))}%</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>

          {/* Budgets, goals, recent */}
          <div className="db-grid">
            <Card
              title="Budget status"
              className="db-third db-c4"
              link={
                data.budgetAlerts.length > 0 ? (
                  <span className="db-tag warn">
                    {data.budgetAlerts.length} {data.budgetAlerts.length === 1 ? "alert" : "alerts"}
                  </span>
                ) : (
                  <SeeAll to="/budgets">All budgets</SeeAll>
                )
              }
            >
              {data.budgetCount === 0 ? (
                <Empty icon="◎" text="No budgets yet. Set one to get early warnings." to="/budgets" cta="Create a budget" />
              ) : data.budgetAlerts.length === 0 ? (
                <Empty icon="✓" text={`All ${data.budgetCount} budgets are on track.`} />
              ) : (
                <>
                  <ul className="db-list">
                    {data.budgetAlerts.map((b) => {
                      const st = BUDGET_STATUS[b.status];
                      return (
                        <li key={b.id}>
                          <div className="db-row">
                            <span className="db-row-name">
                              <i className="db-swatch" style={{ background: b.categoryColor }} />
                              <span>{b.categoryName}</span>
                            </span>
                            <span className={`db-tag ${st.tag}`}>{st.label}</span>
                          </div>
                          <div className="db-bar">
                            <b style={{ width: `${Math.min(Number(b.percentUsed), 100)}%`, background: st.color }} />
                          </div>
                          <p className="db-note">
                            {formatMoney(b.spent, currency)} of {formatMoney(b.limitAmount, currency)} ·{" "}
                            {Math.round(Number(b.percentUsed))}% used
                          </p>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="db-ais">
                    <span className="db-ai-ic" aria-hidden="true">✦</span>
                    <div className="db-ais-t">Want a plan to bring these back on track?</div>
                    <button
                      type="button"
                      className="db-ais-btn"
                      onClick={() =>
                        askAI(
                          "Some of my budgets are near or over the limit. What should I change this month to stay on track?"
                        )
                      }
                    >
                      Ask AI
                    </button>
                  </div>
                </>
              )}
            </Card>

            <Card title="Goals" className="db-third db-c4" link={<SeeAll to="/goals">All goals</SeeAll>}>
              {data.goalCount === 0 ? (
                <Empty icon="⚑" text="No goals yet. Add something to save for." to="/goals" cta="Add a goal" />
              ) : (
                <>
                  <div className="db-row" style={{ alignItems: "baseline" }}>
                    <strong className="font-display fs-5 fw-semibold">
                      {formatMoney(data.goalsSaved, currency)}
                    </strong>
                    <span className="db-pct">{Math.round(stats.goalsPercent)}%</span>
                  </div>
                  <div className="db-bar" style={{ marginTop: 6 }}>
                    <b style={{ width: `${Math.min(stats.goalsPercent, 100)}%`, background: "var(--blue)" }} />
                  </div>
                  <p className="db-note">
                    of {formatMoney(data.goalsTarget, currency)} · {data.goalsCompleted} of {data.goalCount} completed
                  </p>

                  {data.topGoals.length > 0 && (
                    <ul className="db-list" style={{ marginTop: 20 }}>
                      {data.topGoals.map((g) => (
                        <li key={g.id}>
                          <div className="db-row">
                            <span className="db-row-name">
                              <span>{g.icon || "🎯"}</span>
                              <span>{g.name}</span>
                            </span>
                            <span className="db-pct">{Math.round(Number(g.percentSaved))}%</span>
                          </div>
                          <div className="db-bar" style={{ height: 6 }}>
                            <b
                              style={{
                                width: `${Math.min(Number(g.percentSaved), 100)}%`,
                                background: g.status === "OVERDUE" ? "var(--red)" : "var(--blue)",
                              }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </Card>

            <Card title="Latest transactions" className="db-third db-c4">
              {data.recent.length === 0 ? (
                <Empty icon="↗" text="Nothing yet. Add your first income or expense." to="/income" cta="Add income" />
              ) : (
                <ul>
                  {data.recent.map((r, i) => (
                    <li key={i} className="db-tx">
                      <span className="db-ic" style={{ background: r.color || "var(--green)" }}>
                        {(r.title || "?").slice(0, 2).toUpperCase()}
                      </span>
                      <span className="db-tx-main">
                        <strong>{r.title}</strong>
                        <small>{formatDate(r.date)}</small>
                      </span>
                      <span className={`db-tx-amount ${r.type === "INCOME" ? "in" : "out"}`}>
                        {r.type === "INCOME" ? "+" : "−"}
                        {formatMoney(r.amount, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}