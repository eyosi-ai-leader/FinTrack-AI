import { usePageTitle } from "@/hooks/usePageTitle";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import PasswordField from "@/components/forms/PasswordField";
import TextField from "@/components/forms/TextField";
import AuthLayout from "@/components/layout/AuthLayout";
import { useAuth } from "@/hooks/useAuth";
import { resendVerification } from "@/services/auth.service";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  usePageTitle("Log in");
  const navigate = useNavigate();
  const { user, loading, login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [notVerified, setNotVerified] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Go to the dashboard.
  useEffect(() => {
    if (!loading && user) navigate("/dashboard", { replace: true });
  }, [loading, user, navigate]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    setNotVerified(false);
    setResendMessage("");

    const found = {};
    if (!EMAIL_RE.test(form.email.trim())) found.email = "Enter a valid email address";
    if (!form.password) found.password = "Enter your password";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    const result = await login({ email: form.email.trim(), password: form.password });
    setSubmitting(false);

    if (result.ok) {
      navigate("/dashboard", { replace: true });
      return;
    }
    // The password was right but the email is not verified yet
    setNotVerified(result.data?.code === "EMAIL_NOT_VERIFIED");
    setServerError(result.data?.message || "Something went wrong. Please try again.");
  }

  async function handleResend() {
    setResendMessage("");
    const result = await resendVerification(form.email.trim());
    setResendMessage(
      result.ok
        ? "We sent a new verification link. Check your inbox (and spam folder)."
        : result.data?.message || "Could not send the email. Try again later."
    );
  }

  return (
    <AuthLayout>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card vstack gap-3 p-4"
      >
        <div>
          <h1 className="font-display fs-4 fw-semibold">Welcome back</h1>
          <p className="mt-1 ft-text-sm text-body-secondary">Log in to see your finances.</p>
        </div>

        {serverError && (
          <div className="alert alert-danger ft-text-sm mb-0">
            <p>{serverError}</p>
            {notVerified && (
              <button type="button" onClick={handleResend} className="mt-2 fw-semibold text-decoration-underline">
                Send the verification email again
              </button>
            )}
          </div>
        )}
        {resendMessage && (
          <p className="alert alert-success ft-text-sm mb-0">{resendMessage}</p>
        )}

        <TextField label="Email" name="email" type="email" value={form.email}
          onChange={handleChange} error={errors.email}
          placeholder="you@example.com" autoComplete="email" />

        <PasswordField label="Password" name="password" value={form.password}
          onChange={handleChange} error={errors.password}
          placeholder="Your password" autoComplete="current-password" />

        <div className="text-end">
          <Link to="/forgot-password" className="ft-text-sm text-success text-decoration-none ft-hover-underline">
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={submitting}
          className="btn btn-success btn-lg fw-semibold w-100">
          {submitting ? "Logging in..." : "Log in"}
        </button>

        <p className="text-center ft-text-sm text-body-secondary">
          New to FinTrack?{" "}
          <Link to="/register" className="text-success text-decoration-none ft-hover-underline">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}