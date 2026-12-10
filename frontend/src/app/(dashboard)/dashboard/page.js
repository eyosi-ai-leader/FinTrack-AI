"use client";

import { useAuth } from "@/hooks/useAuth";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-5xl">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">Dashboard</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Welcome, {user.fullName}</h1>
      <p className="mt-3 text-muted">
        Logged in as {user.email} · currency {user.currency}
      </p>
      <p className="mt-6 text-sm text-muted">
        The full dashboard comes after Income, Expenses and Budgets are finished.
      </p>
    </div>
  );
}