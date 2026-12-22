import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { InstallButton } from "@/context/InstallContext";
import { useAuth } from "@/hooks/useAuth";
import CopilotPanel from "@/components/copilot/CopilotPanel";

// Shown at the bottom of every page. Edit here if you want to change it.
const DEVELOPER = { name: "Eyosiyas H/Michael", portfolio: "#" };

const NAV = [
  { label: "Dashboard", href: "/dashboard", icon: "▦" },
  { label: "Income", href: "/income", icon: "↗" },
  { label: "Expenses", href: "/expenses", icon: "↘" },
  { label: "Budgets", href: "/budgets", icon: "◎" },
  { label: "Reports", href: "/reports", icon: "▤" },
  { label: "Goals", href: "/goals", icon: "⚑" },
  { label: "Settings", href: "/settings", icon: "⚙" },
];

function NavItem({ item, active, onNavigate }) {
  return (
    <Link
      to={item.href}
      onClick={onNavigate}
      role="menuitem"
      className={`d-flex align-items-center gap-3 rounded-3 px-3 py-2 ft-text-sm ft-transition ${
        active ? "bg-body-tertiary fw-medium text-body" : "text-body-secondary ft-hover-soft ft-hover-ink"
      }`}
    >
      <span className={`ft-w-4 text-center ${active ? "text-success" : ""}`}>{item.icon}</span>
      {item.label}
    </Link>
  );
}

export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  // Esc closes the phone menu
  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div className="min-vh-100 app-shell">
      {/* Sidebar: wide screens only */}
      <aside className="position-sticky top-0 d-none vh-100 flex-column justify-content-between border-end ft-bg-card-40 p-4 ft-blur d-lg-flex">
        <div>
          <Link to="/dashboard" aria-label="Go to dashboard" className="d-inline-block">
            <Logo />
          </Link>
          <nav className="mt-4 vstack gap-1">
            {NAV.map((item) => (
              <NavItem key={item.label} item={item} active={pathname === item.href} />
            ))}
          </nav>
        </div>

        <div className="vstack gap-3">
          <InstallButton />
          <div className="rounded-4 border bg-body-tertiary bg-opacity-75 p-3">
            <p className="text-truncate ft-text-sm fw-medium">{user?.fullName}</p>
            <p className="text-truncate ft-text-xs text-body-secondary">{user?.email}</p>
            <button
              onClick={logout}
              className="btn btn-outline-secondary mt-3 w-100"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      <div className="d-flex min-vh-100 ft-minw-0 flex-column">
        {/* Clicking anywhere outside the open phone menu closes it */}
        {menuOpen && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="position-fixed top-0 bottom-0 start-0 end-0 ft-z-40 ft-cursor-default d-lg-none"
          />
        )}

        {/* Top bar: small screens only */}
        <header className="position-sticky top-0 ft-z-50 border-bottom ft-bg-card ft-blur d-lg-none">
          <div className="d-flex align-items-center justify-content-between p-3">
            <Link to="/dashboard" aria-label="Go to dashboard" onClick={() => setMenuOpen(false)}>
              <Logo />
            </Link>
            <div className="d-flex align-items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Open menu"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="d-grid ft-h-10 ft-w-10 place-items-center rounded-3 border ft-transition ft-hover-soft"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <circle cx="12" cy="5" r="2" />
                  <circle cx="12" cy="12" r="2" />
                  <circle cx="12" cy="19" r="2" />
                </svg>
              </button>
            </div>
          </div>

          {menuOpen && (
            <div
              role="menu"
              className="card position-absolute end-0 me-3 top-100 mt-1 ft-w-64 p-2 shadow-lg"
            >
              <nav className="vstack gap-1">
                {NAV.map((item) => (
                  <NavItem
                    key={item.label}
                    item={item}
                    active={pathname === item.href}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ))}
              </nav>
              <div className="mt-2 vstack gap-3 border-top p-3">
                <InstallButton onDone={() => setMenuOpen(false)} />
                <div>
                  <p className="text-truncate ft-text-sm fw-medium">{user?.fullName}</p>
                  <p className="text-truncate ft-text-xs text-body-secondary">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="btn btn-outline-secondary w-100"
                >
                  Log out
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Top bar: wide screens only */}
        <div className="d-none align-items-center justify-content-end gap-3 border-bottom ft-bg-card-40 px-4 py-3 ft-blur d-lg-flex">
          <span className="ft-text-sm text-body-secondary">{user?.fullName}</span>
          <ThemeToggle />
        </div>

        <main className="flex-fill p-4">{children}</main>

        <footer className="border-top px-4 py-3 text-center ft-text-xs text-body-secondary">
          Developed by{" "}
          <a
            href={DEVELOPER.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="text-success text-decoration-none ft-hover-underline"
          >
            {DEVELOPER.name}
          </a>
        </footer>
      </div>
      <CopilotPanel />
    </div>
  );
}