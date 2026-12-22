import Logo from "@/components/common/Logo";
import { InstallButton } from "@/context/InstallContext";

const BENEFITS = [
  { icon: "↗", color: "text-success", title: "Live numbers", text: "Every figure comes from your own records, never from a sample." },
  { icon: "◎", color: "text-warning", title: "Budgets with early warnings", text: "Know before you overspend, not after." },
  { icon: "▤", color: "text-primary", title: "Clear reports", text: "See where your money goes, month by month." },
];

export default function AuthLayout({ children }) {
  return (
    <main className="min-vh-100 auth-shell">
      {/* Left: branding panel, only on wide screens */}
      <aside className="d-none flex-column justify-content-between border-end ft-bg-card-40 p-5 ft-blur d-lg-flex">
        <Logo size="lg" />

        <div>
          <p className="label-mono">
            Personal finance tracker
          </p>
          <h2 className="mt-3 ft-maxw-md font-display fs-2 fw-semibold lh-sm">
            Take control of your money.
          </h2>

          <ul className="mt-5 vstack gap-4">
            {BENEFITS.map((b) => (
              <li key={b.title} className="d-flex align-items-start gap-3">
                <span className={`d-grid ft-h-11 ft-w-11 flex-shrink-0 place-items-center rounded-4 bg-body-tertiary fs-5 ${b.color}`}>
                  {b.icon}
                </span>
                <div>
                  <p className="font-display fw-semibold">{b.title}</p>
                  <p className="ft-text-sm text-body-secondary">{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-monospace ft-text-xs text-body-secondary">FinTrack · your data stays private to you</p>
      </aside>

      {/* Right: the page content (a form) */}
      <section className="d-flex align-items-center justify-content-center p-4 p-sm-5">
        <div className="w-100 ft-maxw-md">
          <div className="mb-4 d-flex justify-content-center d-lg-none">
            <Logo size="lg" />
          </div>
          {children}
          <div className="mt-3">
            <InstallButton />
          </div>
        </div>
      </section>
    </main>
  );
}