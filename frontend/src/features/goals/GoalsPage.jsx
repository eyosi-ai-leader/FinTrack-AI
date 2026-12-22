import { usePageTitle } from "@/hooks/usePageTitle";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { formatDate, formatMoney } from "@/lib/format";
import { deleteGoal, listGoals } from "@/services/goal.service";
import { AiStrip, Ring, StatCard, askAI } from "@/features/shared/pageUi";
import ContributionModal from "./ContributionModal";
import GoalFormModal from "./GoalFormModal";
import "@/features/dashboard/dashboard.css";

const STATUS = {
  IN_PROGRESS: { label: "In progress", tag: "blue", color: "var(--blue)" },
  COMPLETED: { label: "Completed", tag: "", color: "var(--green)" },
  OVERDUE: { label: "Overdue", tag: "bad", color: "var(--red)" },
};

function deadlineText(g) {
  if (!g.targetDate) return "No deadline";
  if (g.status === "COMPLETED") return `Target date ${formatDate(g.targetDate)}`;
  if (g.daysLeft < 0) return `Was due ${formatDate(g.targetDate)}`;
  if (g.daysLeft === 0) return "Due today";
  return `${g.daysLeft} day${g.daysLeft === 1 ? "" : "s"} left · ${formatDate(g.targetDate)}`;
}

export default function GoalsPage() {
  usePageTitle("Goals");
  const { user, token, logout } = useAuth();
  const currency = user?.currency || "ETB";

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // null = closed. { type: "form", item } or { type: "money", goal, mode }
  const [modal, setModal] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      const result = await listGoals(token);
      if (cancelled) return;

      if (result.ok) {
        setGoals(result.data || []);
      } else if (result.status === 401 || result.status === 403) {
        logout();
        return;
      } else {
        setError(result.data?.message || "Could not load your goals.");
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey, logout]);

  async function handleDelete(goal) {
    if (!window.confirm(`Delete the goal "${goal.name}" and its history?`)) return;
    const result = await deleteGoal(goal.id, token);
    if (result.ok) {
      setReloadKey((k) => k + 1);
    } else {
      setError(result.data?.message || "Could not delete this goal.");
    }
  }

  function handleSaved() {
    setModal(null);
    setReloadKey((k) => k + 1);
  }

  // Unfinished goals first, closest to done at the top; completed goals last
  const sorted = useMemo(
    () =>
      [...goals].sort((a, b) => {
        const aDone = a.status === "COMPLETED" ? 1 : 0;
        const bDone = b.status === "COMPLETED" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return Number(b.percentSaved) - Number(a.percentSaved);
      }),
    [goals]
  );

  const completed = goals.filter((g) => g.status === "COMPLETED").length;
  const active = goals.length - completed;
  const totalSaved = goals.reduce((sum, g) => sum + Number(g.savedAmount), 0);
  const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount), 0);
  const overall = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  return (
    <div className="db">
      {/* Header */}
      <div className="db-head">
        <div>
          <h1 className="db-title">Goals</h1>
          <p className="db-sub">Save toward what matters and watch the progress grow</p>
        </div>
        <div className="db-actions">
          <button
            type="button"
            className="db-btn"
            onClick={() => askAI("How are my savings goals going?")}
          >
            ✦ Ask AI
          </button>
          <button type="button" className="db-btn primary" onClick={() => setModal({ type: "form", item: null })}>
            + Add goal
          </button>
        </div>
      </div>

      {error && <p className="alert alert-danger ft-text-sm mb-3">{error}</p>}

      {/* Four numbers */}
      <div className="db-stats">
        <StatCard
          label="Goals"
          tag={completed > 0 ? { text: `${completed} done`, cls: "" } : null}
          value={String(goals.length)}
          sub={`${active} still in progress`}
        />
        <StatCard
          label="Saved"
          value={formatMoney(totalSaved, currency)}
          sub={`of ${formatMoney(totalTarget, currency)} in total`}
        />
        <StatCard
          label="Still to save"
          value={formatMoney(Math.max(totalTarget - totalSaved, 0), currency)}
          sub="across all goals"
        />
        <StatCard
          label="Overall progress"
          tag={{ text: `${Math.round(overall)}%`, cls: overall >= 100 ? "" : "blue" }}
          value={`${overall.toFixed(1)}%`}
          sub="of all targets reached"
        />
      </div>

      {active > 0 && (
        <AiStrip
          className="flush"
          text="Want help deciding which goal to fund first, and how much to save each month?"
          onClick={() =>
            askAI(
              "Look at my goals and my monthly surplus. Which goal should I fund first, and how much should I save for each every month?"
            )
          }
        />
      )}

      {/* Cards */}
      {loading ? (
        <div className="db-cards">
          {[0, 1, 2].map((i) => (
            <div key={i} className="db-skel" style={{ height: 260 }} />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <section className="db-card">
          <div className="db-empty">
            <span className="db-empty-icon">⚑</span>
            <p>
              No goals yet. Add something you are saving for, like an emergency fund or a laptop. Set a target
              date and we will tell you how much to save each month.
            </p>
            <button type="button" className="db-link-btn" onClick={() => setModal({ type: "form", item: null })}>
              Add your first goal
            </button>
          </div>
        </section>
      ) : (
        <div className="db-cards">
          {sorted.map((g) => {
            const st = STATUS[g.status] || STATUS.IN_PROGRESS;
            const done = g.status === "COMPLETED";
            const hasSaved = Number(g.savedAmount) > 0;
            return (
              <section key={g.id} className="db-card">
                <div className="db-card-head">
                  <h2 className="db-title-row">
                    <span style={{ fontSize: "1.15rem" }}>{g.icon || "🎯"}</span>
                    <span>{g.name}</span>
                  </h2>
                  <span className={`db-tag ${st.tag}`}>{st.label}</span>
                </div>

                <div className="db-cardrow">
                  <Ring percent={Number(g.percentSaved)} color={st.color} size={104} />
                  <div style={{ minWidth: 0 }}>
                    <p className="label-mono">Saved</p>
                    <p className="db-big">{formatMoney(g.savedAmount, currency)}</p>
                    <p className="db-muted">
                      {done
                        ? `Target of ${formatMoney(g.targetAmount, currency)} reached 🎉`
                        : `${formatMoney(g.remaining, currency)} left of ${formatMoney(g.targetAmount, currency)}`}
                    </p>
                  </div>
                </div>

                <p className="db-note">{deadlineText(g)}</p>
                {g.monthlyNeeded != null && (
                  <p className="db-note">
                    Save about {formatMoney(g.monthlyNeeded, currency)} per month to finish on time
                  </p>
                )}

                <div className="db-foot">
                  <div className="db-foot-actions">
                    {!done && (
                      <button
                        type="button"
                        className="db-btn sm"
                        onClick={() => setModal({ type: "money", goal: g, mode: "add" })}
                      >
                        + Add
                      </button>
                    )}
                    {hasSaved && (
                      <button
                        type="button"
                        className="db-btn sm"
                        onClick={() => setModal({ type: "money", goal: g, mode: "withdraw" })}
                      >
                        − Withdraw
                      </button>
                    )}
                  </div>
                  <div className="db-foot-actions">
                    <button type="button" className="db-act" onClick={() => setModal({ type: "form", item: g })}>
                      Edit
                    </button>
                    <button type="button" className="db-act del" onClick={() => handleDelete(g)}>
                      Delete
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {modal?.type === "form" && (
        <GoalFormModal item={modal.item} token={token} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
      {modal?.type === "money" && (
        <ContributionModal
          goal={modal.goal}
          mode={modal.mode}
          token={token}
          currency={currency}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}