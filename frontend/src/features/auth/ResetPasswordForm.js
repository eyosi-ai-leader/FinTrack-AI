"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import PasswordField from "@/components/forms/PasswordField";
import AuthLayout from "@/components/layout/AuthLayout";
import { resetPassword } from "@/services/auth.service";

export default function ResetPasswordForm() {
  const token = useSearchParams().get("token");

  const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");

    const found = {};
    if (form.newPassword.length < 8) {
      found.newPassword = "Use at least 8 characters";
    } else if (!/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) {
      found.newPassword = "Use both letters and numbers";
    }
    if (form.confirmPassword !== form.newPassword) {
      found.confirmPassword = "Passwords do not match";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    const result = await resetPassword({ token, newPassword: form.newPassword });
    setSubmitting(false);

    if (result.ok) {
      setDone(true);
      return;
    }
    setErrors(result.data?.errors?.newPassword ? { newPassword: result.data.errors.newPassword } : {});
    setServerError(result.data?.message || "Something went wrong. Please try again.");
  }

  // Opened without a token (for example someone typed the address by hand)
  if (!token) {
    return (
      <AuthLayout>
        <div className="rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
          <h1 className="font-display text-2xl font-semibold">This link is not valid</h1>
          <p className="mt-2 text-sm text-muted">Request a new password reset link to continue.</p>
          <Link href="/forgot-password"
            className="mt-6 inline-block rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90">
            Request a new link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {done ? (
        <div className="rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-soft text-2xl text-green">
            ✓
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold">Password updated</h1>
          <p className="mt-2 text-sm text-muted">You can now log in with your new password.</p>
          <Link href="/login"
            className="mt-6 inline-block rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90">
            Continue to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate
          className="space-y-4 rounded-2xl border border-line bg-card/80 p-8 backdrop-blur">
          <div>
            <h1 className="font-display text-2xl font-semibold">Choose a new password</h1>
            <p className="mt-1 text-sm text-muted">Use at least 8 characters with letters and numbers.</p>
          </div>

          {serverError && (
            <div className="rounded-lg bg-red/15 p-3 text-sm text-red">
              <p>{serverError}</p>
              <Link href="/forgot-password" className="mt-2 inline-block font-semibold underline">
                Request a new link
              </Link>
            </div>
          )}

          <PasswordField label="New password" name="newPassword" value={form.newPassword}
            onChange={handleChange} error={errors.newPassword} showStrength autoComplete="new-password" />
          <PasswordField label="Confirm new password" name="confirmPassword" value={form.confirmPassword}
            onChange={handleChange} error={errors.confirmPassword} autoComplete="new-password" />

          <button type="submit" disabled={submitting}
            className="w-full rounded-lg bg-green py-3 font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            {submitting ? "Saving..." : "Update password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}