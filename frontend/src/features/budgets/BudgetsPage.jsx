import { usePageTitle } from "@/hooks/usePageTitle";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney } from "@/lib/format";
import { deleteBudget, listBudgets } from "@/services/budget.service";
import { listCategories } from "@/services/expense.service";
import { AiStrip, Ring, StatCard, askAI } from "@/features/shared/pageUi";
import BudgetFormModal, { BUDGET_PERIODS } from "./BudgetFormModal";
import "@/features/dashboard/dashboard.css";

const STATUS = {
  ON_TRACK: { label: "On track", tag: "", color: "var(--green)" },
  APPROACHING_LIMIT: { label: "Approaching limit", tag: "warn", color: "var(--amber)" },
  EXCEEDED: { label: "Exceeded", tag: "bad", color: "var(--red)" },
};

export default function BudgetsPage() {
  usePageTitle("Budgets");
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
  const needAttention = approaching + exceeded;
  // Every budget converted to "per month" (weekly x 52 ÷ 12, yearly ÷ 12)
  const monthlyTotal = budgets.reduce((sum, b) => sum + Number(b.monthlyLimit ?? b.limitAmount), 0);

  return (
    <div className="db">
      {/* Header */}
      <div className="db-head">
        <div>
          <h1 className="db-title">Budgets</h1>
          <p className="db-sub">One card per category, with an early warning before you overspend</p>
        </div>
        <div className="db-actions">
          <button type="button" className="db-btn" onClick={() => askAI("How are my budgets doing this month?")}>
            ✦ Ask AI
          </button>
          <button
            type="button"
            className="db-btn primary"
            onClick={() => setModal({ item: null })}
            disabled={categories.length === 0}
          >
            + Add budget
          </button>
        </div>
      </div>

      {error && <p className="alert alert-danger ft-text-sm mb-3">{error}</p>}

      {/* Four numbers */}
      <div className="db-stats">
        <StatCard label="Budgets" value={String(budgets.length)} sub="active budgets" />
        <StatCard
          label="Total per month"
          value={formatMoney(monthlyTotal, currency)}
          sub="all budgets converted to monthly"
        />
        <StatCard
          label="Approaching limit"
          tag={approaching > 0 ? { text: "Watch", cls: "warn" } : null}
          value={String(approaching)}
          sub={approaching === 1 ? "budget needs attention" : "budgets need attention"}
        />
        <StatCard
          label="Exceeded"
          tag={exceeded > 0 ? { text: "Over limit", cls: "bad" } : null}
          value={String(exceeded)}
          sub={exceeded === 1 ? "budget is over its limit" : "budgets are over their limit"}
        />
      </div>

      {needAttention > 0 && (
        <AiStrip
          className="flush"
          text={`${needAttention} ${needAttention === 1 ? "budget needs" : "budgets need"} your attention. Want a plan to get back on track?`}
          onClick={() =>
            askAI("Some of my budgets are near or over the limit. Which categories should I cut, and by how much?")
          }
        />
      )}

      {/* Cards */}
      {loading ? (
        <div className="db-cards">
          {[0, 1, 2].map((i) => (
            <div key={i} className="db-skel" style={{ height: 230 }} />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <section className="db-card">
          <div className="db-empty">
            <span className="db-empty-icon">◎</span>
            <p>
              No budgets yet. Set a limit for a category like Food or Transport, and we will warn you before
              you go over.
            </p>
            {categories.length > 0 && (
              <button type="button" className="db-link-btn" onClick={() => setModal({ item: null })}>
                Create your first budget
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="db-cards">
          {sorted.map((b) => {
            const st = STATUS[b.status] || STATUS.ON_TRACK;
            const left = Number(b.remaining);
            const periodLabel = BUDGET_PERIODS.find((p) => p.value === b.period)?.label || b.period;
            return (
              <section key={b.id} className="db-card">
                <div className="db-card-head">
                  <h2 className="db-title-row">
                    <i className="db-swatch" style={{ background: b.categoryColor }} />
                    <span>{b.categoryName}</span>
                  </h2>
                  <span className={`db-tag ${st.tag}`}>{st.label}</span>
                </div>

                <div className="db-cardrow">
                  <Ring percent={Number(b.percentUsed)} color={st.color} />
                  <div style={{ minWidth: 0 }}>
                    <p className="label-mono">Spent</p>
                    <p className="db-big">{formatMoney(b.spent, currency)}</p>
                    <p className="db-muted">
                      of {formatMoney(b.limitAmount, currency)} ·{" "}
                      {left >= 0 ? `${formatMoney(left, currency)} left` : `${formatMoney(-left, currency)} over`}
                    </p>
                  </div>
                </div>

                {b.period !== "MONTHLY" && b.monthlyLimit != null && (
                  <p className="db-note">≈ {formatMoney(b.monthlyLimit, currency)} per month</p>
                )}
                <p className="db-note">
                  {periodLabel} · {formatDate(b.periodStart)} – {formatDate(b.periodEnd)} · warns at{" "}
                  {b.alertThreshold}%
                </p>

                <div className="db-foot" style={{ justifyContent: "flex-end" }}>
                  <div className="db-foot-actions">
                    <button type="button" className="db-act" onClick={() => setModal({ item: b })}>Edit</button>
                    <button type="button" className="db-act del" onClick={() => handleDelete(b)}>Delete</button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {modal && (
        <BudgetFormModal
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