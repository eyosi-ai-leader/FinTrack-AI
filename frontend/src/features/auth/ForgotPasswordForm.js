"use client";

import Link from "next/link";
import { useState } from "react";
import TextField from "@/components/forms/TextField";
import AuthLayout from "@/components/layout/AuthLayout";
import { forgotPassword } from "@/services/auth.service";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordForm() {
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
        <div className="rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-soft text-2xl text-green">
            ✉
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold">Check your email</h1>
          <p className="mt-2 text-sm text-muted">
            If an account exists for {email.trim()}, we sent a link to reset your password.
            The link works for 1 hour. Check your spam folder too.
          </p>
          <Link href="/login"
            className="mt-6 inline-block rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90">
            Back to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate
          className="space-y-4 rounded-2xl border border-line bg-card/80 p-8 backdrop-blur">
          <div>
            <h1 className="font-display text-2xl font-semibold">Forgot your password?</h1>
            <p className="mt-1 text-sm text-muted">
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
            className="w-full rounded-lg bg-green py-3 font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            {submitting ? "Sending..." : "Send reset link"}
          </button>

          <p className="text-center text-sm text-muted">
            <Link href="/login" className="text-green hover:underline">Back to log in</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}