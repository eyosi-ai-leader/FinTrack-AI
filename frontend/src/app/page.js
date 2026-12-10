"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ONBOARDING_KEY } from "@/lib/constants";

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (user) {
      router.replace("/dashboard");
      return;
    }

    let seen = false;
    try {
      seen = localStorage.getItem(ONBOARDING_KEY) === "true";
    } catch {}
    router.replace(seen ? "/login" : "/onboarding");
  }, [loading, user, router]);

  return <main className="grid min-h-screen place-items-center text-muted">Loading…</main>;
}