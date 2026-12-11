"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { InstallButton } from "@/context/InstallContext";
import { useAuth } from "@/hooks/useAuth";

// Shown at the bottom of every page. Edit here if you want to change it.
const DEVELOPER = { name: "Eyosiyas H/Michael", email: "eyosiyas.tesema.ai@gmail.com" };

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
      href={item.href}
      onClick={onNavigate}
      role="menuitem"
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
        active ? "bg-soft font-medium text-ink" : "text-muted hover:bg-soft hover:text-ink"
      }`}
    >
      <span className={`w-4 text-center ${active ? "text-green" : ""}`}>{item.icon}</span>
      {item.label}
    </Link>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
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
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      {/* Sidebar: wide screens only */}
      <aside className="sticky top-0 hidden h-screen flex-col justify-between border-r border-line bg-card/40 p-5 backdrop-blur lg:flex">
        <div>
          <Link href="/dashboard" aria-label="Go to dashboard" className="inline-block">
            <Logo />
          </Link>
          <nav className="mt-8 space-y-1">
            {NAV.map((item) => (
              <NavItem key={item.label} item={item} active={pathname === item.href} />
            ))}
          </nav>
        </div>

        <div className="space-y-3">
          <InstallButton />
          <div className="rounded-xl border border-line bg-soft/60 p-3">
            <p className="truncate text-sm font-medium">{user?.fullName}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
            <button
              onClick={logout}
              className="mt-3 w-full rounded-lg border border-line py-2 text-sm transition hover:bg-soft"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        {/* Clicking anywhere outside the open phone menu closes it */}
        {menuOpen && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 cursor-default lg:hidden"
          />
        )}

        {/* Top bar: small screens only */}
        <header className="sticky top-0 z-50 border-b border-line bg-card/80 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between p-4">
            <Link href="/dashboard" aria-label="Go to dashboard" onClick={() => setMenuOpen(false)}>
              <Logo />
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Open menu"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="grid h-10 w-10 place-items-center rounded-lg border border-line transition hover:bg-soft"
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
              className="absolute right-4 top-full mt-1 w-64 rounded-2xl border border-line bg-card p-2 shadow-2xl"
            >
              <nav className="space-y-1">
                {NAV.map((item) => (
                  <NavItem
                    key={item.label}
                    item={item}
                    active={pathname === item.href}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ))}
              </nav>
              <div className="mt-2 space-y-3 border-t border-line p-3">
                <InstallButton onDone={() => setMenuOpen(false)} />
                <div>
                  <p className="truncate text-sm font-medium">{user?.fullName}</p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full rounded-lg border border-line py-2 text-sm transition hover:bg-soft"
                >
                  Log out
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Top bar: wide screens only */}
        <div className="hidden items-center justify-end gap-3 border-b border-line bg-card/40 px-8 py-3 backdrop-blur lg:flex">
          <span className="text-sm text-muted">{user?.fullName}</span>
          <ThemeToggle />
        </div>

        <main className="flex-1 p-5 sm:p-8">{children}</main>

        <footer className="border-t border-line px-5 py-5 text-center text-xs text-muted sm:px-8">
          Developed by {DEVELOPER.name} ·{" "}
          <a href={`mailto:${DEVELOPER.email}`} className="text-green hover:underline">
            {DEVELOPER.email}
          </a>
        </footer>
      </div>
    </div>
  );
}