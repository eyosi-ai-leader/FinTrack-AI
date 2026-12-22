import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "@/components/layout/ProtectedRoute";
import Home from "@/pages/Home";
import OnboardingFlow from "@/features/onboarding/OnboardingFlow";
import LoginForm from "@/features/auth/LoginForm";
import RegisterForm from "@/features/auth/RegisterForm";
import ForgotPasswordForm from "@/features/auth/ForgotPasswordForm";
import ResetPasswordForm from "@/features/auth/ResetPasswordForm";
import VerifyEmail from "@/features/auth/VerifyEmail";
import DashboardPage from "@/features/dashboard/DashboardPage";
import IncomePage from "@/features/income/IncomePage";
import ExpensesPage from "@/features/expenses/ExpensesPage";
import BudgetsPage from "@/features/budgets/BudgetsPage";
import ReportsPage from "@/features/reports/ReportsPage";
import GoalsPage from "@/features/goals/GoalsPage";
import SettingsPage from "@/features/settings/SettingsPage";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/onboarding" element={<OnboardingFlow />} />
      <Route path="/terms" element={<Terms />} />
<Route path="/privacy" element={<Privacy />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/register" element={<RegisterForm />} />
      <Route path="/forgot-password" element={<ForgotPasswordForm />} />
      <Route path="/reset-password" element={<ResetPasswordForm />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/income" element={<IncomePage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/budgets" element={<BudgetsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}