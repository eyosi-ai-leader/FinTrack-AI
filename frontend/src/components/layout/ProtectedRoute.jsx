import { Navigate, Outlet } from "react-router-dom";
import AppShell from "@/components/layout/AppShell";
import AiAssistant from "@/features/ai/AiAssistant";
import { useAuth } from "@/hooks/useAuth";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return <main className="min-vh-100 d-flex align-items-center justify-content-center">Loading…</main>;
  }
  if (!user) return <Navigate to="/login" replace />;
  return (
    <AppShell>
      <Outlet />
      <AiAssistant />
    </AppShell>
  );
}