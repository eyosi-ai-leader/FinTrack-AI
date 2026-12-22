import { Sparkline } from "@/features/dashboard/DashboardCharts";

// Opens the copilot drawer and sends this question
export function askAI(message) {
  window.dispatchEvent(new CustomEvent("copilot:ask", { detail: { message } }));
}

// Tag like "▲ 12%" comparing two numbers. goodWhenUp: income up is good, expenses up is bad.
export function changeTag(now, before, goodWhenUp) {
  const a = Number(now);
  const b = Number(before);
  if (b === 0) return { text: a > 0 ? "New" : "—", cls: "flat" };
  const pct = ((a - b) / b) * 100;
  if (Math.abs(pct) < 0.5) return { text: "No change", cls: "flat" };
  const up = pct > 0;
  return { text: `${up ? "▲" : "▼"} ${Math.abs(pct).toFixed(0)}%`, cls: up === goodWhenUp ? "" : "bad" };
}

// Compares the selected month with the month before it, using the dashboard's month list.
// key is "income" or "expenses". Returns null when there is no earlier month to compare with.
export function monthChange(months, cursor, key, goodWhenUp) {
  const i = months.findIndex((m) => m.year === cursor.year && m.month === cursor.month + 1);
  if (i < 1) return null;
  return changeTag(months[i][key], months[i - 1][key], goodWhenUp);
}

export function StatCard({ label, tag, value, sub, spark, sparkColor }) {
  return (
    <div className="db-card">
      <div className="db-stat-top">
        <span className="label-mono">{label}</span>
        {tag && <span className={`db-tag ${tag.cls}`}>{tag.text}</span>}
      </div>
      <p className="db-value" title={value}>{value}</p>
      <p className="db-muted">{sub}</p>
      {spark && spark.length > 1 && <Sparkline values={spark} color={sparkColor} />}
    </div>
  );
}

export function Card({ title, right, className = "", children }) {
  return (
    <section className={`db-card ${className}`}>
      <div className="db-card-head">
        <h2 className="db-card-title">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export function MonthSwitcher({ label, onPrev, onNext }) {
  return (
    <div className="db-month">
      <button type="button" className="db-month-btn" onClick={onPrev} aria-label="Previous month">◀</button>
      <span className="db-month-label">{label}</span>
      <button type="button" className="db-month-btn" onClick={onNext} aria-label="Next month">▶</button>
    </div>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="db-filters">
      {options.map((name) => (
        <button
          key={name}
          type="button"
          className={`db-chip ${value === name ? "on" : ""}`}
          onClick={() => onChange(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

// className "flush" removes the top gap so the strip can sit on its own between sections
export function AiStrip({ text, button = "Ask AI", onClick, className = "" }) {
  return (
    <div className={`db-ais ${className}`}>
      <span className="db-ai-ic" aria-hidden="true">✦</span>
      <div className="db-ais-t">{text}</div>
      <button type="button" className="db-ais-btn" onClick={onClick}>{button}</button>
    </div>
  );
}

// Circular progress with the percent in the middle (over 100% simply shows a full ring)
export function Ring({ percent, color, size = 96 }) {
  const value = Number(percent) || 0;
  const filled = Math.max(0, Math.min(value, 100));
  return (
    <div className="db-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 42 42" style={{ transform: "rotate(-90deg)" }} aria-hidden="true">
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--line)" strokeWidth="4" />
        {filled > 0 && (
          <circle
            cx="21"
            cy="21"
            r="15.9155"
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${100 - filled}`}
          />
        )}
      </svg>
      <span className="db-ring-mid">{Math.round(value)}%</span>
    </div>
  );
}