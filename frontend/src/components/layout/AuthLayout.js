import Logo from "@/components/common/Logo";
import { InstallButton } from "@/context/InstallContext";

const BENEFITS = [
  { icon: "↗", color: "text-green", title: "Live numbers", text: "Every figure comes from your own records, never from a sample." },
  { icon: "◎", color: "text-amber", title: "Budgets with early warnings", text: "Know before you overspend, not after." },
  { icon: "▤", color: "text-blue", title: "Clear reports", text: "See where your money goes, month by month." },
];

export default function AuthLayout({ children }) {
  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Left: branding panel, only on wide screens */}
      <aside className="hidden flex-col justify-between border-r border-line bg-card/40 p-12 backdrop-blur lg:flex">
        <Logo size="lg" />

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            Personal finance tracker
          </p>
          <h2 className="mt-3 max-w-md font-display text-4xl font-semibold leading-tight">
            Take control of your money.
          </h2>

          <ul className="mt-10 space-y-6">
            {BENEFITS.map((b) => (
              <li key={b.title} className="flex items-start gap-4">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-soft text-xl ${b.color}`}>
                  {b.icon}
                </span>
                <div>
                  <p className="font-display font-semibold">{b.title}</p>
                  <p className="text-sm text-muted">{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-xs text-muted">FinTrack · your data stays private to you</p>
      </aside>

      {/* Right: the page content (a form) */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center lg:hidden">
            <Logo size="lg" />
          </div>
          {children}
          <div className="mt-4">
            <InstallButton />
          </div>
        </div>
      </section>
    </main>
  );
}