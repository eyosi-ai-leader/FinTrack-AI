"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PasswordField from "@/components/forms/PasswordField";
import TextField from "@/components/forms/TextField";
import AuthLayout from "@/components/layout/AuthLayout";
import { useAuth } from "@/hooks/useAuth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const router = useRouter();
  const { user, loading, login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Go to the dashboard.
  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");

    const found = {};
    if (!EMAIL_RE.test(form.email.trim())) found.email = "Enter a valid email address";
    if (!form.password) found.password = "Enter your password";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    const result = await login({ email: form.email.trim(), password: form.password });
    setSubmitting(false);

    if (result.ok) {
      router.replace("/dashboard");
      return;
    }
    setServerError(result.data?.message || "Something went wrong. Please try again.");
  }

  return (
    <AuthLayout>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 rounded-2xl border border-line bg-card/80 p-8 backdrop-blur"
      >
        <div>
          <h1 className="font-display text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Log in to see your finances.</p>
        </div>

        {serverError && (
          <p className="rounded-lg bg-red/15 p-3 text-sm text-red">{serverError}</p>
        )}

        <TextField label="Email" name="email" type="email" value={form.email}
          onChange={handleChange} error={errors.email}
          placeholder="you@example.com" autoComplete="email" />

        <PasswordField label="Password" name="password" value={form.password}
          onChange={handleChange} error={errors.password}
          placeholder="Your password" autoComplete="current-password" />

        <div className="text-right">
          <Link href="/forgot-password" className="text-sm text-green hover:underline">
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={submitting}
          className="w-full rounded-lg bg-green py-3 font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
          {submitting ? "Logging in..." : "Log in"}
        </button>

        <p className="text-center text-sm text-muted">
          New to FinTrack?{" "}
          <Link href="/register" className="text-green hover:underline">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}