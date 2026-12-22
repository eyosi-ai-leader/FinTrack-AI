import { usePageTitle } from "@/hooks/usePageTitle";
import { Link } from "react-router-dom";
import { useState } from "react";
import TextField from "@/components/forms/TextField";
import AuthLayout from "@/components/layout/AuthLayout";
import { forgotPassword } from "@/services/auth.service";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordForm() {
  usePageTitle("Forgot password");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!EMAIL_RE.test(email.trim())) {
      setError("Enter a valid email address");
      return;
    }

    setSubmitting(true);
    const result = await forgotPassword(email.trim());
    setSubmitting(false);

    if (result.ok) {
      setSent(true);
      return;
    }
    setError(result.data?.errors?.email || result.data?.message || "Something went wrong. Please try again.");
  }

  return (
    <AuthLayout>
      {sent ? (
        <div className="card p-4 text-center">
          <div className="mx-auto d-grid ft-h-14 ft-w-14 place-items-center rounded-4 bg-body-tertiary fs-4 text-success">
            ✉
          </div>
          <h1 className="mt-4 font-display fs-4 fw-semibold">Check your email</h1>
          <p className="mt-2 ft-text-sm text-body-secondary">
            If an account exists for {email.trim()}, we sent a link to reset your password.
            The link works for 1 hour. Check your spam folder too.
          </p>
          <Link to="/login"
            className="btn btn-success btn-lg fw-semibold mt-4 d-inline-block">
            Back to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate
          className="card vstack gap-3 p-4">
          <div>
            <h1 className="font-display fs-4 fw-semibold">Forgot your password?</h1>
            <p className="mt-1 ft-text-sm text-body-secondary">
              Enter your email and we will send you a link to choose a new one.
            </p>
          </div>

          <TextField label="Email" name="email" type="email" value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            error={error} placeholder="you@example.com" autoComplete="email" />

          <button type="submit" disabled={submitting}
            className="btn btn-success btn-lg fw-semibold w-100">
            {submitting ? "Sending..." : "Send reset link"}
          </button>

          <p className="text-center ft-text-sm text-body-secondary">
            <Link to="/login" className="text-success text-decoration-none ft-hover-underline">Back to log in</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}