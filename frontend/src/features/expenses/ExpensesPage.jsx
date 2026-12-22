import { usePageTitle } from "@/hooks/usePageTitle";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney, monthLabel, monthRange } from "@/lib/format";
import { PAYMENT_METHODS, RECURRENCES, labelOf } from "@/lib/options";
import { deleteExpense, listCategories, listExpenses } from "@/services/expense.service";
import { getDashboard } from "@/services/report.service";
import { EXPENSE_COLOR } from "@/features/dashboard/DashboardCharts";
import { AiStrip, Card, Chips, MonthSwitcher, StatCard, askAI, monthChange } from "@/features/shared/pageUi";
import ExpenseFormModal from "./ExpenseFormModal";
import "@/features/dashboard/dashboard.css";

// How many days of the selected month have passed (used for the daily average)
function daysElapsed(year, month) {
  const now = new Date();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  if (year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth())) return 0;
  if (year === now.getFullYear() && month === now.getMonth()) return now.getDate();
  return daysInMonth;
}

export default function ExpensesPage() {
  usePageTitle("Expenses");
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [months, setMonths] = useState([]); // last months from the dashboard, for the small chart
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

  // Monthly history for the small chart and the change tag on the first card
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
    // periodAmount = the part of each record that belongs to this month.
    // The server already converted daily, weekly and yearly amounts to the month.
    const amountOf = (i) => Number(i.periodAmount ?? i.amount);

    const total = items.reduce((sum, i) => sum + amountOf(i), 0);
    const recurringItems = items.filter((i) => i.recurrence !== "NONE");
    const recurring = recurringItems.reduce((sum, i) => sum + amountOf(i), 0);
    const recurringCount = recurringItems.length;

    const groups = {};
    items.forEach((i) => {
      if (!groups[i.categoryName]) groups[i.categoryName] = { value: 0, color: i.categoryColor };
      groups[i.categoryName].value += amountOf(i);
    });
    const byCategory = Object.entries(groups)
      .map(([name, g]) => ({ name, value: g.value, color: g.color }))
      .sort((a, b) => b.value - a.value);

    // One-time spending is averaged over the days that passed; repeating bills over the whole month
    const days = daysElapsed(cursor.year, cursor.month);
    const monthDays = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const dailyAverage = (days > 0 ? (total - recurring) / days : 0) + recurring / monthDays;

    return { total, recurring, recurringCount, byCategory, top: byCategory[0], dailyAverage };
  }, [items, cursor]);

  const visible = filter === "All" ? items : items.filter((i) => i.categoryName === filter);
  const label = monthLabel(cursor.year, cursor.month);

  return (
    <div className="db">
      {/* Header */}
      <div className="db-head">
        <div>
          <h1 className="db-title">Expenses</h1>
          <p className="db-sub">Where your money goes, by category and payment method</p>
        </div>
        <div className="db-actions">
          <MonthSwitcher label={label} onPrev={() => changeMonth(-1)} onNext={() => changeMonth(1)} />
          <button type="button" className="db-btn" onClick={() => askAI("Where is my money going this month?")}>
            ✦ Ask AI
          </button>
          <button
            type="button"
            className="db-btn primary"
            onClick={() => setModal({ item: null })}
            disabled={categories.length === 0}
          >
            + Add expense
          </button>
        </div>
      </div>

      {error && <p className="alert alert-danger ft-text-sm mb-3">{error}</p>}

      {/* Four numbers */}
      <div className="db-stats">
        <StatCard
          label="Total spent"
          tag={monthChange(months, cursor, "expenses", false)}
          value={formatMoney(stats.total, currency)}
          sub={`${items.length} ${items.length === 1 ? "expense" : "expenses"} this month`}
          spark={months.map((m) => m.expenses)}
          sparkColor={EXPENSE_COLOR}
        />
        <StatCard
          label="Largest category"
          tag={
            stats.top && stats.total > 0
              ? { text: `${Math.round((stats.top.value / stats.total) * 100)}%`, cls: "" }
              : null
          }
          value={stats.top ? stats.top.name : "—"}
          sub={stats.top ? `${formatMoney(stats.top.value, currency)} of spending` : "No spending yet"}
        />
        <StatCard
          label="Recurring bills"
          tag={{
            text: `${stats.recurringCount} ${stats.recurringCount === 1 ? "item" : "items"}`,
            cls: stats.recurringCount > 0 ? "warn" : "flat",
          }}
          value={formatMoney(stats.recurring, currency)}
          sub="repeat every period"
        />
        <StatCard
          label="Daily average"
          value={formatMoney(stats.dailyAverage, currency)}
          sub="per day this month"
        />
      </div>

      {/* Categories + records */}
      <div className="db-grid">
        <Card title="Spending by category" className="db-c5">
          {stats.byCategory.length === 0 ? (
            <div className="db-empty">
              <span className="db-empty-icon">◔</span>
              <p>No spending in {label} yet.</p>
            </div>
          ) : (
            <ul className="db-list">
              {stats.byCategory.map((c) => {
                const pct = stats.total > 0 ? (c.value / stats.total) * 100 : 0;
                return (
                  <li key={c.name}>
                    <div className="db-row">
                      <span className="db-row-name">
                        <i className="db-swatch" style={{ background: c.color }} />
                        <span>{c.name}</span>
                      </span>
                      <span className="d-flex align-items-center gap-2">
                        <span className="db-amount">{formatMoney(c.value, currency)}</span>
                        <span className="db-pct">{Math.round(pct)}%</span>
                      </span>
                    </div>
                    <div className="db-bar">
                      <b style={{ width: `${Math.min(pct, 100)}%`, background: c.color }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Recent expenses" className="db-c7">
          {stats.byCategory.length > 1 && (
            <Chips
              options={["All", ...stats.byCategory.map((c) => c.name)]}
              value={filter}
              onChange={setFilter}
            />
          )}

          {loading ? (
            <div className="db-skel" style={{ height: 160 }} />
          ) : visible.length === 0 ? (
            <div className="db-empty">
              <span className="db-empty-icon">↘</span>
              <p>No expenses recorded for {label}.</p>
              {categories.length > 0 && (
                <button type="button" className="db-link-btn" onClick={() => setModal({ item: null })}>
                  Add your first expense
                </button>
              )}
            </div>
          ) : (
            <div className="db-table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Payment</th>
                    <th>Amount</th>
                    <th>Category</th>
                    <th>Method</th>
                    <th>Date</th>
                    <th>Repeats</th>
                    <th className="db-acts">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="db-pn">
                          <span className="db-ic" style={{ background: item.categoryColor }}>
                            {item.title.slice(0, 2).toUpperCase()}
                          </span>
                          <span>
                            {item.title}
                            {item.notes && <small>{item.notes}</small>}
                          </span>
                        </div>
                      </td>
                      <td className="db-num">
                        −{formatMoney(item.periodAmount ?? item.amount, currency)}
                        {item.recurrence !== "NONE" && (
                          <small>
                            {formatMoney(item.amount, currency)} {labelOf(RECURRENCES, item.recurrence).toLowerCase()}
                          </small>
                        )}
                      </td>
                      <td>
                        <span className="db-cat">
                          <i className="db-swatch" style={{ background: item.categoryColor }} />
                          {item.categoryName}
                        </span>
                      </td>
                      <td className="db-soft">{labelOf(PAYMENT_METHODS, item.paymentMethod)}</td>
                      <td className="db-soft">{formatDate(item.expenseDate)}</td>
                      <td>
                        {item.recurrence === "NONE" ? (
                          <span className="db-soft">—</span>
                        ) : (
                          <span className="db-tag warn">{labelOf(RECURRENCES, item.recurrence)}</span>
                        )}
                      </td>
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

          {stats.recurringCount > 0 && (
            <AiStrip
              text="Some of your bills repeat every period. Want help finding what you could trim?"
              onClick={() =>
                askAI("Look at my recurring expenses. Which ones could I reduce or cancel to save money?")
              }
            />
          )}
        </Card>
      </div>

      {modal && (
        <ExpenseFormModal
          item={modal.item}
          categories={categories}
          token={token}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}