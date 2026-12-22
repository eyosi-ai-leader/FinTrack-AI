import { usePageTitle } from "@/hooks/usePageTitle";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthLabel, monthRange } from "@/lib/format";
import { PAYMENT_METHODS, RECURRENCES, labelOf } from "@/lib/options";
import { deleteIncome, listIncome } from "@/services/income.service";
import { getDashboard } from "@/services/report.service";
import { Donut, INCOME_COLOR, TrendChart, formatCompact } from "@/features/dashboard/DashboardCharts";
import { AiStrip, Card, Chips, MonthSwitcher, StatCard, askAI, monthChange } from "@/features/shared/pageUi";
import IncomeFormModal from "./IncomeFormModal";
import "@/features/dashboard/dashboard.css";

const COLORS = ["var(--green)", "var(--blue)", "var(--purple)", "var(--amber)", "var(--red)"];

export default function IncomePage() {
  usePageTitle("Income");
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [items, setItems] = useState([]);
  const [months, setMonths] = useState([]); // last months from the dashboard, for the trend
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

  // Monthly history for the trend chart and the small chart on the first card
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    getDashboard(token).then((result) => {
      if (!cancelled && result.ok) setMonths(result.data?.months || []);
    });
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey]);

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
    // periodAmount = the part of each record that belongs to this month.
    // The server already converted daily, weekly and yearly amounts to the month.
    const amountOf = (i) => Number(i.periodAmount ?? i.amount);

    const total = items.reduce((sum, i) => sum + amountOf(i), 0);
    const recurringItems = items.filter((i) => i.recurrence !== "NONE");
    const recurring = recurringItems.reduce((sum, i) => sum + amountOf(i), 0);

    const totals = {};
    items.forEach((i) => {
      totals[i.source] = (totals[i.source] || 0) + amountOf(i);
    });
    const bySource = Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({ name, value, color: COLORS[i % COLORS.length] }));

    return { total, recurring, recurringCount: recurringItems.length, bySource, top: bySource[0] };
  }, [items]);

  const sources = useMemo(() => stats.bySource.map((s) => s.name), [stats]);
  const visible = filter === "All" ? items : items.filter((i) => i.source === filter);
  const label = monthLabel(cursor.year, cursor.month);

  return (
    <div className="db">
      {/* Header */}
      <div className="db-head">
        <div>
          <h1 className="db-title">Income</h1>
          <p className="db-sub">Money received, by source and date</p>
        </div>
        <div className="db-actions">
          <MonthSwitcher label={label} onPrev={() => changeMonth(-1)} onNext={() => changeMonth(1)} />
          <button type="button" className="db-btn" onClick={() => askAI("Summarize my income this month")}>
            ✦ Ask AI
          </button>
          <button type="button" className="db-btn primary" onClick={() => setModal({ item: null })}>
            + Add income
          </button>
        </div>
      </div>

      {error && <p className="alert alert-danger ft-text-sm mb-3">{error}</p>}

      {/* Four numbers */}
      <div className="db-stats">
        <StatCard
          label="Total income"
          tag={monthChange(months, cursor, "income", true)}
          value={formatMoney(stats.total, currency)}
          sub={`${items.length} ${items.length === 1 ? "record" : "records"} this month`}
          spark={months.map((m) => m.income)}
          sparkColor={INCOME_COLOR}
        />
        <StatCard
          label="Recurring"
          tag={{ text: `${stats.recurringCount} ${stats.recurringCount === 1 ? "record" : "records"}`, cls: "blue" }}
          value={formatMoney(stats.recurring, currency)}
          sub="from repeating sources"
        />
        <StatCard
          label="Top source"
          tag={
            stats.top && stats.total > 0
              ? { text: `${Math.round((stats.top.value / stats.total) * 100)}%`, cls: "" }
              : null
          }
          value={stats.top ? stats.top.name : "—"}
          sub={stats.top ? "of total income" : "No income yet"}
        />
        <StatCard
          label="Sources"
          value={String(stats.bySource.length)}
          sub="different sources this month"
        />
      </div>

      {/* Breakdown + trend */}
      <div className="db-grid">
        <Card title="Income by source" className="db-c4">
          {stats.bySource.length === 0 ? (
            <div className="db-empty">
              <span className="db-empty-icon">◔</span>
              <p>No income in {label} yet.</p>
            </div>
          ) : (
            <>
              <Donut
                slices={stats.bySource}
                centerTop={formatCompact(stats.total, currency)}
                centerBottom="total"
              />
              <ul className="db-list" style={{ gap: 12 }}>
                {stats.bySource.map((s) => (
                  <li key={s.name} className="db-row">
                    <span className="db-row-name">
                      <i className="db-swatch" style={{ background: s.color }} />
                      <span>{s.name}</span>
                    </span>
                    <span className="d-flex align-items-center gap-2">
                      <span className="db-amount">{formatMoney(s.value, currency)}</span>
                      <span className="db-pct">
                        {stats.total > 0 ? Math.round((s.value / stats.total) * 100) : 0}%
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card title="Income trend" className="db-c8">
          <div className="db-legend mb-3">
            <span><i style={{ background: INCOME_COLOR }} />Income</span>
            <span>Last {months.length || "few"} months</span>
          </div>
          <TrendChart months={months} currency={currency} showExpenses={false} />
          <AiStrip
            text="Want to know how stable your income is, and how to improve it?"
            onClick={() =>
              askAI("Look at my income sources and history. How stable is my income and what can I improve?")
            }
          />
        </Card>
      </div>

      {/* Records */}
      <div className="db-grid">
        <Card title="Income records" className="db-c12">
          {sources.length > 1 && (
            <Chips options={["All", ...sources]} value={filter} onChange={setFilter} />
          )}

          {loading ? (
            <div className="db-skel" style={{ height: 160 }} />
          ) : visible.length === 0 ? (
            <div className="db-empty">
              <span className="db-empty-icon">↗</span>
              <p>No income recorded for {label}.</p>
              <button type="button" className="db-link-btn" onClick={() => setModal({ item: null })}>
                Add your first record
              </button>
            </div>
          ) : (
            <div className="db-table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Repeats</th>
                    <th>Method</th>
                    <th className="db-acts">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="db-pn">
                          <span className="db-ic" style={{ background: "var(--green)" }}>
                            {item.source.slice(0, 2).toUpperCase()}
                          </span>
                          <span>
                            {item.source}
                            {item.notes && <small>{item.notes}</small>}
                          </span>
                        </div>
                      </td>
                      <td className="db-num in">
                        +{formatMoney(item.periodAmount ?? item.amount, currency)}
                        {item.recurrence !== "NONE" && (
                          <small>
                            {formatMoney(item.amount, currency)} {labelOf(RECURRENCES, item.recurrence).toLowerCase()}
                          </small>
                        )}
                      </td>
                      <td className="db-soft">{formatDate(item.incomeDate)}</td>
                      <td>
                        <span className={`db-tag ${item.recurrence === "NONE" ? "blue" : ""}`}>
                          {labelOf(RECURRENCES, item.recurrence)}
                        </span>
                      </td>
                      <td className="db-soft">{labelOf(PAYMENT_METHODS, item.paymentMethod)}</td>
                      <td className="db-acts">
                        <button type="button" className="db-act" onClick={() => setModal({ item })}>Edit</button>
                        <button type="button" className="db-act del" onClick={() => handleDelete(item)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {modal && (
        <IncomeFormModal item={modal.item} token={token} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
    </div>
  );
}