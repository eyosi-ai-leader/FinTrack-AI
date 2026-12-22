import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ONBOARDING_KEY } from "@/lib/constants";

export default function Home() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (user) {
      navigate("/dashboard", { replace: true });
      return;
    }
    let seen = false;
    try {
      seen = localStorage.getItem(ONBOARDING_KEY) === "true";
    } catch {}
    navigate(seen ? "/login" : "/onboarding", { replace: true });
  }, [loading, user, navigate]);

  return <main className="min-vh-100 d-flex align-items-center justify-content-center">Loading…</main>;
}
