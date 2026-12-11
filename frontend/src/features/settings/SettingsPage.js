"use client";

import { useState } from "react";
import PasswordField from "@/components/forms/PasswordField";
import TextField from "@/components/forms/TextField";
import { useAuth } from "@/hooks/useAuth";
import { changePassword, resendVerification, updateProfile } from "@/services/auth.service";
import { cleanPhone } from "@/lib/validators";

const PHONE_RE = /^(\+251|251|0)?[79]\d{8}$/;
const CURRENCIES = ["ETB", "USD", "EUR", "GBP"];

const BTN_PRIMARY =
  "rounded-lg bg-green px-6 py-2.5 text-sm font-semibold text-on transition hover:opacity-90 disabled:opacity-50";

function Panel({ title, subtitle, children }) {
  return (
    <section className="rounded-2xl border border-line bg-card/80 p-6 backdrop-blur">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{subtitle}</p>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

// "+251911223344" -> "0911223344" so the field shows what people type
function showPhone(phone) {
  if (!phone) return "";
  return phone.startsWith("+251") ? `0${phone.slice(4)}` : phone;
}

// Shown only while the email is not verified
function VerifyNotice() {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  if (user.emailVerified) return null;

  async function handleResend() {
    setSending(true);
    setMessage("");
    const result = await resendVerification(user.email);
    setSending(false);
    setMessage(
      result.ok
        ? "We sent a new verification link. Check your inbox (and spam folder)."
        : result.data?.message || "Could not send the email. Try again later."
    );
  }

  return (
    <div className="rounded-2xl border border-amber/40 bg-amber/10 p-5">
      <p className="font-display font-semibold text-amber">Your email is not verified yet</p>
      <p className="mt-1 text-sm text-muted">
        We sent a link to {user.email}. Open it to verify your account.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button onClick={handleResend} disabled={sending}
          className="rounded-lg border border-line px-4 py-2 text-sm transition hover:bg-soft disabled:opacity-50">
          {sending ? "Sending..." : "Send the email again"}
        </button>
        {message && <span className="text-sm text-muted">{message}</span>}
      </div>
    </div>
  );
}

function ProfileForm() {
  const { user, token, updateUser } = useAuth();
  const [form, setForm] = useState({
    fullName: user.fullName,
    phone: showPhone(user.phone),
    currency: user.currency,
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    setMessage({ type: "", text: "" });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const found = {};
    if (form.fullName.trim().length < 2) found.fullName = "Enter your full name";
    if (form.phone.trim() && !PHONE_RE.test(cleanPhone(form.phone))) {
      found.phone = "Enter a valid Ethiopian number, e.g. 0911223344";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    const result = await updateProfile(
      {
        fullName: form.fullName.trim(),
        phone: cleanPhone(form.phone) || null,
        currency: form.currency,
      },
      token
    );
    setSaving(false);

    if (result.ok) {
      updateUser(result.data);
      setMessage({ type: "ok", text: "Profile saved" });
      return;
    }
    setErrors(result.data?.errors || {});
    setMessage({ type: "error", text: result.data?.message || "Could not save your profile." });
  }

  return (
    <Panel title="Profile" subtitle="Your name, phone number and the currency used across the app">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {message.text && (
          <p className={`rounded-lg p-3 text-sm ${
            message.type === "ok" ? "bg-green/15 text-green" : "bg-red/15 text-red"
          }`}>
            {message.text}
          </p>
        )}

        <TextField label="Full name" name="fullName" value={form.fullName}
          onChange={handleChange} error={errors.fullName} maxLength={100} />

        <TextField label="Email" name="email" value={user.email} disabled readOnly
          hint={user.emailVerified ? "Verified ✓" : "Not verified yet"} />

        <TextField label="Phone" name="phone" type="tel" optional value={form.phone}
          onChange={handleChange} error={errors.phone} placeholder="0911223344" />

        <div>
          <label htmlFor="currency"
            className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            Currency
          </label>
          <select id="currency" name="currency" value={form.currency} onChange={handleChange}
            className="w-full rounded-lg border border-line bg-soft px-4 py-3 text-sm outline-none transition focus:border-green">
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">
            This changes how amounts are shown. Existing amounts are not converted.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button type="submit" disabled={saving} className={BTN_PRIMARY}>
            {saving ? "Saving..." : "Save profile"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

function PasswordForm() {
  const { token } = useAuth();
  const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    setMessage({ type: "", text: "" });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const found = {};
    if (!form.currentPassword) found.currentPassword = "Enter your current password";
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

    setSaving(true);
    const result = await changePassword(
      { currentPassword: form.currentPassword, newPassword: form.newPassword },
      token
    );
    setSaving(false);

    if (result.ok) {
      setForm(empty);
      setMessage({ type: "ok", text: "Password changed" });
      return;
    }
    setErrors(result.data?.errors || {});
    setMessage({ type: "error", text: result.data?.message || "Could not change your password." });
  }

  return (
    <Panel title="Change password" subtitle="Use a password you do not use anywhere else">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {message.text && (
          <p className={`rounded-lg p-3 text-sm ${
            message.type === "ok" ? "bg-green/15 text-green" : "bg-red/15 text-red"
          }`}>
            {message.text}
          </p>
        )}

        <PasswordField label="Current password" name="currentPassword" value={form.currentPassword}
          onChange={handleChange} error={errors.currentPassword} autoComplete="current-password" />
        <PasswordField label="New password" name="newPassword" value={form.newPassword}
          onChange={handleChange} error={errors.newPassword} showStrength autoComplete="new-password" />
        <PasswordField label="Confirm new password" name="confirmPassword" value={form.confirmPassword}
          onChange={handleChange} error={errors.confirmPassword} autoComplete="new-password" />

        <div className="flex justify-end pt-1">
          <button type="submit" disabled={saving} className={BTN_PRIMARY}>
            {saving ? "Saving..." : "Change password"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl font-semibold">Settings</h1>
      <p className="mt-1 text-muted">Manage your account</p>

      <div className="mt-6 space-y-6">
        <VerifyNotice />
        <ProfileForm />
        <PasswordForm />
      </div>
    </div>
  );
}