import { usePageTitle } from "@/hooks/usePageTitle";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthRange, toDateString } from "@/lib/format";
import { getReport } from "@/services/report.service";
import { EXPENSE_COLOR, INCOME_COLOR } from "@/features/dashboard/DashboardCharts";
import { AiStrip, Card, Chips, StatCard, askAI, changeTag } from "@/features/shared/pageUi";
import "@/features/dashboard/dashboard.css";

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

// 4,800 -> 5,000 | 1,234 -> 1,500 (a clean top value for the chart)
function niceMax(raw) {
  if (raw <= 0) return 100;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return (Math.ceil((raw / pow) * 2) / 2) * pow;
}

function monthName(m, withYear) {
  return new Date(m.year, m.month - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: withYear ? "2-digit" : undefined,
  });
}

// Saves the report as a CSV file (opens in Excel)
function downloadCsv(report) {
  const rows = [
    ["Month", "Income", "Expenses", "Net", "Savings rate %"],
    ...report.months.map((m) => {
      const inc = Number(m.income);
      const exp = Number(m.expenses);
      return [`${m.year}-${String(m.month).padStart(2, "0")}`, inc, exp, inc - exp, inc > 0 ? (((inc - exp) / inc) * 100).toFixed(1) : ""];
    }),
    [],
    ["Expense category", "Total", "Percent"],
    ...report.expensesByCategory.map((c) => [c.name, c.total, Number(c.percent).toFixed(1)]),
    [],
    ["Income source", "Total", "Percent"],
    ...report.incomeBySource.map((s) => [s.name, s.total, Number(s.percent).toFixed(1)]),
  ];
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fintrack-report-${report.from}-to-${report.to}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------------- Pieces ---------------- */

// Two bars per month: income (green) and expenses (blue)
function GroupedBars({ months, currency }) {
  const n = months.length;
  const max = niceMax(Math.max(...months.map((m) => Math.max(Number(m.income), Number(m.expenses)))));
  const withYear = new Set(months.map((m) => m.year)).size > 1;
  const every = Math.ceil(n / 12);

  return (
    <div className="rp-bars">
      {months.map((m, i) => {
        const full = new Date(m.year, m.month - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
        return (
          <div
            key={`${m.year}-${m.month}`}
            className="rp-group"
            tabIndex={0}
            aria-label={`${full}: income ${formatMoney(m.income, currency)}, expenses ${formatMoney(m.expenses, currency)}`}
          >
            <i style={{ height: `${(Number(m.income) / max) * 100}%`, background: INCOME_COLOR }} />
            <i style={{ height: `${(Number(m.expenses) / max) * 100}%`, background: EXPENSE_COLOR }} />
            {i % every === 0 && <span>{monthName(m, withYear)}</span>}
            <div className="db-tip">
              <strong>{full}</strong>
              <div>
                <span><i style={{ background: INCOME_COLOR }} />Income</span>
                <b>{formatMoney(m.income, currency)}</b>
              </div>
              <div>
                <span><i style={{ background: EXPENSE_COLOR }} />Expenses</span>
                <b>{formatMoney(m.expenses, currency)}</b>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Rows with a colored bar showing each share of the total
function ShareList({ rows, currency, empty }) {
  if (rows.length === 0) {
    return (
      <div className="db-empty">
        <p>{empty}</p>
      </div>
    );
  }
  return (
    <ul className="db-list">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="db-row">
            <span className="db-row-name">
              <i className="db-swatch" style={{ background: r.color }} />
              <span>{r.name}</span>
            </span>
            <span className="d-flex align-items-center gap-2">
              <span className="db-amount">{formatMoney(r.total, currency)}</span>
              <span className="db-pct">{Number(r.percent).toFixed(1)}%</span>
            </span>
          </div>
          <div className="db-bar">
            <b style={{ width: `${Math.min(Number(r.percent), 100)}%`, background: r.color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------------- Page ---------------- */

export default function ReportsPage() {
  usePageTitle("Reports");
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [preset, setPreset] = useState("this-month");
  const [range, setRange] = useState(() => rangeFor("this-month"));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function choosePreset(label) {
    const key = PRESETS.find((p) => p.label === label)?.key || "this-month";
    setPreset(key);
    if (key !== "custom") setRange(rangeFor(key));
  }

  useEffect(() => {
    if (!token) return;
    if (!range.from || !range.to || range.to < range.from) {
      setError("Choose a valid date range (the end date must not be before the start date).");
      setLoading(false);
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

  const hasData = report && (Number(report.totalIncome) > 0 || Number(report.totalExpenses) > 0);
  const months = report?.months || [];

  // "vs last month" tags use only months that have already started
  const now = new Date();
  const nowIndex = now.getFullYear() * 12 + now.getMonth() + 1;
  const past = months.filter((m) => m.year * 12 + m.month <= nowIndex);
  const last = past[past.length - 1];
  const prev = past[past.length - 2];
  const incomeTag = prev ? changeTag(last.income, prev.income, true) : null;
  const expenseTag = prev ? changeTag(last.expenses, prev.expenses, false) : null;

  const net = Number(report?.net ?? 0);
  const rate = report?.savingsRate == null ? null : Number(report.savingsRate);
  const withYear = new Set(months.map((m) => m.year)).size > 1;

  return (
    <div className="db">
      {/* Header */}
      <div className="db-head">
        <div>
          <h1 className="db-title">Reports</h1>
          <p className="db-sub">
            Calculated live from your income and expenses · {formatDate(range.from)} – {formatDate(range.to)}
          </p>
        </div>
        <div className="db-actions">
          <button
            type="button"
            className="db-btn"
            disabled={!report}
            onClick={() =>
              askAI(
                `Explain my report from ${range.from} to ${range.to}: what went well, what worries you, and what should I change?`
              )
            }
          >
            ✦ Ask AI
          </button>
        </div>
      </div>

      {/* Period */}
      <div className="db-controls">
        <Chips
          options={PRESETS.map((p) => p.label)}
          value={PRESETS.find((p) => p.key === preset)?.label}
          onChange={choosePreset}
        />
        {preset === "custom" && (
          <div className="db-dates">
            <label>
              From
              <input
                type="date"
                className="db-date"
                value={range.from}
                onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
              />
            </label>
            <label>
              To
              <input
                type="date"
                className="db-date"
                value={range.to}
                onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
              />
            </label>
          </div>
        )}
      </div>

      {error && <p className="alert alert-danger ft-text-sm mb-3">{error}</p>}

      {loading && !report ? (
        <>
          <div className="db-stats">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="db-skel" style={{ height: 156 }} />
            ))}
          </div>
          <div className="db-grid">
            <div className="db-c7 db-skel" style={{ height: 320 }} />
            <div className="db-c5 db-skel" style={{ height: 320 }} />
          </div>
        </>
      ) : report ? (
        <div style={{ opacity: loading ? 0.7 : 1, transition: "opacity 0.2s ease" }}>
          {/* Four numbers */}
          <div className="db-stats">
            <StatCard
              label="Total income"
              tag={incomeTag}
              value={formatMoney(report.totalIncome, currency)}
              sub={`${report.incomeBySource.length} ${report.incomeBySource.length === 1 ? "source" : "sources"}`}
              spark={months.map((m) => m.income)}
              sparkColor={INCOME_COLOR}
            />
            <StatCard
              label="Total expenses"
              tag={expenseTag}
              value={formatMoney(report.totalExpenses, currency)}
              sub={`about ${formatMoney(report.averageDailySpend, currency)} per day`}
              spark={months.map((m) => m.expenses)}
              sparkColor={EXPENSE_COLOR}
            />
            <StatCard
              label="Net savings"
              tag={net > 0 ? { text: "Surplus", cls: "" } : net < 0 ? { text: "Deficit", cls: "bad" } : { text: "Even", cls: "flat" }}
              value={formatMoney(report.net, currency)}
              sub="income − expenses"
              spark={months.map((m) => Number(m.income) - Number(m.expenses))}
              sparkColor={net < 0 ? "var(--red)" : "var(--green)"}
            />
            <StatCard
              label="Savings rate"
              value={rate == null ? "—" : `${rate.toFixed(1)}%`}
              sub={rate == null ? "No income in this period" : "net ÷ income × 100"}
              spark={months.map((m) =>
                Number(m.income) > 0 ? ((Number(m.income) - Number(m.expenses)) / Number(m.income)) * 100 : 0
              )}
              sparkColor="var(--purple)"
            />
          </div>

          {!hasData ? (
            <div className="db-grid">
              <Card title="Nothing to report for this period" className="db-c12">
                <div className="db-empty">
                  <span className="db-empty-icon">▤</span>
                  <p>Add income and expenses, or pick a different date range.</p>
                </div>
              </Card>
            </div>
          ) : (
            <>
              {/* Chart + formula */}
              <div className="db-grid">
                <Card title="Income vs expenses" className="db-c7">
                  <div className="db-legend mb-3">
                    <span><i style={{ background: INCOME_COLOR }} />Income</span>
                    <span><i style={{ background: EXPENSE_COLOR }} />Expenses</span>
                  </div>
                  <GroupedBars months={months} currency={currency} />
                </Card>

                <Card title="Formula check" className="db-c5">
                  <div className="rp-trace">
                    Net savings = {formatMoney(report.totalIncome, currency)} − {formatMoney(report.totalExpenses, currency)} ={" "}
                    <b>{formatMoney(report.net, currency)}</b>
                    <br />
                    {rate == null ? (
                      <>
                        Savings rate = <b>—</b> (no income in this period)
                      </>
                    ) : (
                      <>
                        Savings rate = {formatMoney(report.net, currency)} ÷ {formatMoney(report.totalIncome, currency)} × 100 ={" "}
                        <b>{rate.toFixed(1)}%</b>
                      </>
                    )}
                    <br />
                    Daily spend = expenses ÷ days = <b>{formatMoney(report.averageDailySpend, currency)}</b>
                    <br />
                    If income is 0, the rate is not calculated (no divide by zero).
                  </div>
                  <AiStrip
                    text="Want this report explained in plain words, with one thing to change?"
                    button="Explain"
                    onClick={() =>
                      askAI(
                        `Explain my report from ${range.from} to ${range.to} in plain words and give me one thing to change.`
                      )
                    }
                  />
                </Card>
              </div>

              {/* Category + monthly table */}
              <div className="db-grid">
                <Card title="Where your money went" className="db-c6">
                  <ShareList rows={report.expensesByCategory} currency={currency} empty="No expenses in this period." />
                </Card>

                <Card
                  title="Net cash flow by month"
                  className="db-c6"
                  right={
                    <button type="button" className="db-btn sm" onClick={() => downloadCsv(report)}>
                      Export CSV
                    </button>
                  }
                >
                  <div className="db-table-wrap">
                    <table className="db-table">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th>Income</th>
                          <th>Expenses</th>
                          <th>Net</th>
                          <th>Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {months.map((m) => {
                          const inc = Number(m.income);
                          const exp = Number(m.expenses);
                          const mNet = inc - exp;
                          const mRate = inc > 0 ? (mNet / inc) * 100 : null;
                          return (
                            <tr key={`${m.year}-${m.month}`}>
                              <td>{monthName(m, withYear)}</td>
                              <td className="db-num">{formatMoney(inc, currency)}</td>
                              <td className="db-num">{formatMoney(exp, currency)}</td>
                              <td className={`db-num ${mNet >= 0 ? "in" : ""}`} style={mNet < 0 ? { color: "var(--db-rt)" } : undefined}>
                                {mNet >= 0 ? "+" : "−"}
                                {formatMoney(Math.abs(mNet), currency)}
                              </td>
                              <td>
                                {mRate == null ? (
                                  <span className="db-soft">—</span>
                                ) : (
                                  <span className={`db-tag ${mRate < 0 ? "bad" : ""}`}>{mRate.toFixed(1)}%</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>

              {/* Income, payment methods, biggest expense */}
              <div className="db-grid">
                <Card title="Where your income came from" className="db-c4">
                  <ShareList
                    rows={report.incomeBySource.map((s) => ({ ...s, color: "var(--green)" }))}
                    currency={currency}
                    empty="No income in this period."
                  />
                </Card>

                <Card title="How you paid" className="db-c4">
                  <ShareList
                    rows={report.paymentMethods.map((p) => ({
                      name: PAYMENT_LABELS[p.method] || p.method,
                      total: p.total,
                      percent: p.percent,
                      color: "var(--blue)",
                    }))}
                    currency={currency}
                    empty="No expenses in this period."
                  />
                </Card>

                <Card title="Biggest expense" className="db-c4">
                  {report.biggestExpense ? (
                    <div>
                      <p className="rp-big">{formatMoney(report.biggestExpense.amount, currency)}</p>
                      <p style={{ marginTop: 6 }}>{report.biggestExpense.title}</p>
                      <p className="db-note">{formatDate(report.biggestExpense.date)}</p>
                    </div>
                  ) : (
                    <div className="db-empty">
                      <p>No expenses in this period.</p>
                    </div>
                  )}
                </Card>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}