// Income (green) and expenses (red) bars, one pair per month. Pure CSS, no chart library.
// months = [{ year, month (1-12), income, expenses }]
import { formatMoney } from "@/lib/format";

export default function MonthlyBars({ months, currency }) {
  const max = Math.max(1, ...months.flatMap((m) => [Number(m.income), Number(m.expenses)]));
  const longRange = months.length > 12;

  function barHeight(value) {
    const v = Number(value);
    if (v <= 0) return "0%";
    return `${Math.max((v / max) * 100, 2)}%`;
  }

  return (
    <div>
      <div className="d-flex gap-3 overflow-x-auto pb-1">
        {months.map((m) => {
          const label = new Date(m.year, m.month - 1, 1).toLocaleDateString("en-US", {
            month: "short",
            year: longRange ? "2-digit" : undefined,
          });
          return (
            <div key={`${m.year}-${m.month}`} className="d-flex ft-minw-44px flex-fill flex-column align-items-center">
              <div className="d-flex ft-h-40 w-100 align-items-end justify-content-center gap-1">
                <div className="w-100 ft-maxw-18px rounded-top"
                  style={{ height: barHeight(m.income), background: "var(--green)" }}
                  title={`${label} income: ${formatMoney(m.income, currency)}`} />
                <div className="w-100 ft-maxw-18px rounded-top"
                  style={{ height: barHeight(m.expenses), background: "var(--red)" }}
                  title={`${label} expenses: ${formatMoney(m.expenses, currency)}`} />
              </div>
              <span className="mt-2 font-monospace ft-text-11 text-body-secondary">{label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 d-flex gap-3 ft-text-xs text-body-secondary">
        <span className="d-flex align-items-center gap-1">
          <i className="ft-h-2 ft-w-2 rounded-pill" style={{ background: "var(--green)" }} /> Income
        </span>
        <span className="d-flex align-items-center gap-1">
          <i className="ft-h-2 ft-w-2 rounded-pill" style={{ background: "var(--red)" }} /> Expenses
        </span>
      </div>
    </div>
  );
}