"use client";

import Logo from "@/components/common/Logo";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <Logo />
          <button
            onClick={logout}
            className="rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-soft"
          >
            Log out
          </button>
        </div>

        <section className="mt-10 rounded-2xl border border-line bg-card/80 p-8 backdrop-blur">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">Dashboard</p>
          <h1 className="mt-2 font-display text-3xl font-semibold">Welcome, {user.fullName}</h1>
          <p className="mt-3 text-muted">
            Logged in as {user.email} · currency {user.currency}
          </p>
          <p className="mt-6 text-sm text-muted">The real dashboard comes next.</p>
        </section>
      </div>
    </main>
  );
}