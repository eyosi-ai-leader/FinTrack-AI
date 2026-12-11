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
      <div className="flex gap-3 overflow-x-auto pb-1">
        {months.map((m) => {
          const label = new Date(m.year, m.month - 1, 1).toLocaleDateString("en-US", {
            month: "short",
            year: longRange ? "2-digit" : undefined,
          });
          return (
            <div key={`${m.year}-${m.month}`} className="flex min-w-[44px] flex-1 flex-col items-center">
              <div className="flex h-40 w-full items-end justify-center gap-1">
                <div className="w-full max-w-[18px] rounded-t"
                  style={{ height: barHeight(m.income), background: "var(--green)" }}
                  title={`${label} income: ${formatMoney(m.income, currency)}`} />
                <div className="w-full max-w-[18px] rounded-t"
                  style={{ height: barHeight(m.expenses), background: "var(--red)" }}
                  title={`${label} expenses: ${formatMoney(m.expenses, currency)}`} />
              </div>
              <span className="mt-2 font-mono text-[11px] text-muted">{label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full" style={{ background: "var(--green)" }} /> Income
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full" style={{ background: "var(--red)" }} /> Expenses
        </span>
      </div>
    </div>
  );
}