"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";

const NAV = [
  { label: "Dashboard", href: "/dashboard", icon: "▦" },
  { label: "Income", href: "/income", icon: "↗" },
  { label: "Expenses", href: "/expenses", icon: "↘" },
  { label: "Budgets", href: "/budgets", icon: "◎" },
  { label: "Reports", href: "/reports", icon: "▤" },
  { label: "Goals", href: "/goals", icon: "⚑" },
  { label: "Settings", href: "/settings", icon: "⚙" },
];

function NavItem({ item, active, compact = false }) {
  const base = compact
    ? "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm"
    : "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm";

  if (!item.href) {
    return (
      <span className={`${base} cursor-not-allowed text-muted/50`}>
        <span className="w-4 text-center">{item.icon}</span>
        {item.label}
        {!compact && (
          <span className="ml-auto rounded bg-soft px-1.5 py-0.5 font-mono text-[10px] uppercase">
            Soon
          </span>
        )}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      className={`${base} transition ${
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

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      {/* Sidebar: wide screens only */}
      <aside className="sticky top-0 hidden h-screen flex-col justify-between border-r border-line bg-card/40 p-5 backdrop-blur lg:flex">
        <div>
          <Logo />
          <nav className="mt-8 space-y-1">
            {NAV.map((item) => (
              <NavItem key={item.label} item={item} active={pathname === item.href} />
            ))}
          </nav>
        </div>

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
      </aside>

      <div className="min-w-0">
        {/* Top bar: small screens only */}
        <header className="border-b border-line bg-card/40 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between p-4">
            <Logo />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                onClick={logout}
                className="rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-soft"
              >
                Log out
              </button>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
            {NAV.map((item) => (
              <NavItem key={item.label} item={item} active={pathname === item.href} compact />
            ))}
          </nav>
        </header>

        {/* Top bar: wide screens only */}
        <div className="hidden items-center justify-end gap-3 border-b border-line bg-card/40 px-8 py-3 backdrop-blur lg:flex">
          <span className="text-sm text-muted">{user?.fullName}</span>
          <ThemeToggle />
        </div>

        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}