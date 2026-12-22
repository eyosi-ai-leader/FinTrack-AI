// Small SVG charts for the dashboard. Pure React, no chart library.
import { useId } from "react";
import { formatMoney } from "@/lib/format";

export const INCOME_COLOR = "var(--green)";
export const EXPENSE_COLOR = "var(--blue)";

// 4,800 -> "ETB 4.8K"
export function formatCompact(amount, currency = "ETB") {
  const n = Number(amount) || 0;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(n);
  } catch {
    return `${currency} ${n}`;
  }
}

const compactNumber = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// Smooth curve through [[x, y], ...]
function smoothPath(points) {
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

// 4,800 -> 5,000 | 1,234 -> 1,500 (a clean top value for the chart)
function niceMax(raw) {
  if (raw <= 0) return 100;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return (Math.ceil((raw / pow) * 2) / 2) * pow;
}

/* ---------------- Sparkline (inside the stat cards) ---------------- */
export function Sparkline({ values, color = "var(--green)" }) {
  const id = useId().replace(/:/g, "");
  const nums = values.map(Number);
  if (nums.length < 2) return <div className="db-spark" />;

  const max = Math.max(...nums);
  const min = Math.min(...nums);
  const range = max - min;
  const pts = nums.map((v, i) => [
    (i / (nums.length - 1)) * 100,
    range === 0 ? 14 : 24 - ((v - min) / range) * 20,
  ]);
  const line = smoothPath(pts);

  return (
    <svg className="db-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L100,28 L0,28 Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/* ---------------- Income vs expenses line chart ---------------- */
// months = [{ year, month (1-12), income, expenses }]
export function TrendChart({ months, currency, showExpenses = true }) {
  const uid = useId().replace(/:/g, "");
  const n = months.length;

  if (n < 2) {
    return <p className="db-muted">Not enough history yet to draw a chart.</p>;
  }

  const inc = months.map((m) => Number(m.income));
  const exp = months.map((m) => Number(m.expenses));
  const max = niceMax(Math.max(...inc, ...(showExpenses ? exp : [0])));
  const longRange = n > 12;

  // Plot area runs from y=4 (top) to y=96 (bottom) inside a 0-100 box
  const X = (i) => ((i + 0.5) / n) * 100;
  const Y = (v) => 96 - (v / max) * 92;
  const incPts = inc.map((v, i) => [X(i), Y(v)]);
  const expPts = exp.map((v, i) => [X(i), Y(v)]);
  const incLine = smoothPath(incPts);
  const expLine = smoothPath(expPts);
  const ticks = [0, 1, 2, 3, 4].map((k) => ({ value: (max * k) / 4, y: 96 - (k / 4) * 92 }));

  const labelOf = (m) =>
    new Date(m.year, m.month - 1, 1).toLocaleDateString("en-US", {
      month: "short",
      year: longRange ? "2-digit" : undefined,
    });

  return (
    <div className="db-chart">
      <div className="db-y" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t.y} style={{ top: `${t.y}%` }}>
            {compactNumber.format(t.value)}
          </span>
        ))}
      </div>

      <div className="db-plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}i`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={INCOME_COLOR} stopOpacity="0.3" />
              <stop offset="1" stopColor={INCOME_COLOR} stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${uid}e`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={EXPENSE_COLOR} stopOpacity="0.18" />
              <stop offset="1" stopColor={EXPENSE_COLOR} stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((t) => (
            <line
              key={t.y}
              x1="0"
              x2="100"
              y1={t.y}
              y2={t.y}
              stroke="var(--line)"
              strokeWidth="1"
              strokeDasharray="3 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {showExpenses && (
            <path d={`${expLine} L${X(n - 1)},96 L${X(0)},96 Z`} fill={`url(#${uid}e)`} />
          )}
          <path d={`${incLine} L${X(n - 1)},96 L${X(0)},96 Z`} fill={`url(#${uid}i)`} />
          {showExpenses && (
            <path d={expLine} fill="none" stroke={EXPENSE_COLOR} strokeWidth="2.5"
              strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          )}
          <path d={incLine} fill="none" stroke={INCOME_COLOR} strokeWidth="2.5"
            strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Hover / keyboard focus columns, one per month */}
        <div className="db-cols">
          {months.map((m, i) => {
            const full = new Date(m.year, m.month - 1, 1).toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            });
            return (
              <div
                key={`${m.year}-${m.month}`}
                className={`db-col${i === 0 ? " first" : ""}${i === n - 1 ? " last" : ""}`}
                tabIndex={0}
                aria-label={`${full}: income ${formatMoney(m.income, currency)}${
                  showExpenses ? `, expenses ${formatMoney(m.expenses, currency)}` : ""
                }`}
              >
                <i className="db-dot" style={{ bottom: `${4 + (inc[i] / max) * 92}%`, background: INCOME_COLOR }} />
                {showExpenses && (
                  <i className="db-dot" style={{ bottom: `${4 + (exp[i] / max) * 92}%`, background: EXPENSE_COLOR }} />
                )}
                <div className="db-tip">
                  <strong>{full}</strong>
                  <div>
                    <span><i style={{ background: INCOME_COLOR }} />Income</span>
                    <b>{formatMoney(m.income, currency)}</b>
                  </div>
                  {showExpenses && (
                    <div>
                      <span><i style={{ background: EXPENSE_COLOR }} />Expenses</span>
                      <b>{formatMoney(m.expenses, currency)}</b>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="db-x" aria-hidden="true">
        {months.map((m) => (
          <span key={`${m.year}-${m.month}`}>{labelOf(m)}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Donut ---------------- */
// slices = [{ name, value, color }]
export function Donut({ slices, centerTop, centerBottom }) {
  const R = 15.9155; // circumference = 100, so values map to percentages
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const gap = slices.length > 1 ? 0.8 : 0;
  let cumulative = 0;

  return (
    <div className="db-donut">
      <svg viewBox="0 0 42 42" role="img" aria-label="Spending breakdown">
        <circle cx="21" cy="21" r={R} fill="none" stroke="var(--line)" strokeWidth="5" />
        {total > 0 &&
          slices.map((s) => {
            const pct = (s.value / total) * 100;
            const offset = 100 - cumulative + 25;
            cumulative += pct;
            return (
              <circle
                key={s.name}
                cx="21"
                cy="21"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth="5"
                strokeDasharray={`${Math.max(pct - gap, 0)} ${100 - Math.max(pct - gap, 0)}`}
                strokeDashoffset={offset}
              />
            );
          })}
      </svg>
      <div className="db-donut-mid">
        <strong>{centerTop}</strong>
        <span className="db-muted">{centerBottom}</span>
      </div>
    </div>
  );
}