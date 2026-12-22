import { usePageTitle } from "@/hooks/usePageTitle";
import { useState } from "react";
import PasswordField from "@/components/forms/PasswordField";
import TextField from "@/components/forms/TextField";
import { useAuth } from "@/hooks/useAuth";
import { useRedirectAfter } from "@/hooks/useRedirectAfter";
import { changePassword, resendVerification, updateProfile } from "@/services/auth.service";
import { cleanPhone } from "@/lib/validators";
import "@/features/dashboard/dashboard.css";

const PHONE_RE = /^(\+251|251|0)?[79]\d{8}$/;
const CURRENCIES = ["ETB", "USD", "EUR", "GBP"];

const BTN_PRIMARY =
  "btn btn-success fw-semibold";

function Panel({ title, subtitle, children }) {
  return (
    <section className="db-card">
      <h2 className="db-card-title">{title}</h2>
      <p className="db-muted" style={{ marginTop: 4 }}>{subtitle}</p>
      <div className="mt-4 vstack gap-3">{children}</div>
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
    <div className="rounded-4 border border-warning border-opacity-50 bg-warning bg-opacity-10 p-4">
      <p className="font-display fw-semibold text-warning">Your email is not verified yet</p>
      <p className="mt-1 ft-text-sm text-body-secondary">
        We sent a link to {user.email}. Open it to verify your account.
      </p>
      <div className="mt-3 d-flex flex-wrap align-items-center gap-3">
        <button onClick={handleResend} disabled={sending}
          className="btn btn-outline-secondary ft-disabled">
          {sending ? "Sending..." : "Send the email again"}
        </button>
        {message && <span className="ft-text-sm text-body-secondary">{message}</span>}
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
  const [done, setDone] = useState(false); // true after a successful save
  const redirectToDashboard = useRedirectAfter("/dashboard");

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
      setDone(true);
      setMessage({
        type: "ok",
        text: "Thank you! Your profile was updated successfully. Taking you to your dashboard...",
      });
      redirectToDashboard();
      return;
    }
    setErrors(result.data?.errors || {});
    setMessage({ type: "error", text: result.data?.message || "Could not save your profile." });
  }

  return (
    <Panel title="Profile" subtitle="Your name, phone number and the currency used across the app">
      <form onSubmit={handleSubmit} noValidate className="vstack gap-3">
        {message.text && (
          <div role="alert" className={`alert mb-0 ft-text-sm ${
            message.type === "ok" ? "alert-success" : "alert-danger"
          }`}>
            {message.text}
          </div>
        )}

        <TextField label="Full name" name="fullName" value={form.fullName}
          onChange={handleChange} error={errors.fullName} maxLength={100} />

        <TextField label="Email" name="email" value={user.email} disabled readOnly
          hint={user.emailVerified ? "Verified ✓" : "Not verified yet"} />

        <TextField label="Phone" name="phone" type="tel" optional value={form.phone}
          onChange={handleChange} error={errors.phone} placeholder="0911223344" />

        <div>
          <label htmlFor="currency"
            className="label-mono mb-1 d-block">
            Currency
          </label>
          <select id="currency" name="currency" value={form.currency} onChange={handleChange}
            className="form-select">
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <p className="mt-1 ft-text-xs text-body-secondary">
            This changes how amounts are shown. Existing amounts are not converted.
          </p>
        </div>

        <div className="d-flex justify-content-end pt-1">
          <button type="submit" disabled={saving || done} className={BTN_PRIMARY}>
            {saving ? "Saving..." : done ? "Saved ✓" : "Save profile"}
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
  const [done, setDone] = useState(false); // true after a successful change
  const redirectToDashboard = useRedirectAfter("/dashboard");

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
      setDone(true);
      setMessage({
        type: "ok",
        text: "Thank you! Your password was changed successfully. Taking you to your dashboard...",
      });
      redirectToDashboard();
      return;
    }
    setErrors(result.data?.errors || {});
    setMessage({ type: "error", text: result.data?.message || "Could not change your password." });
  }

  return (
    <Panel title="Change password" subtitle="Use a password you do not use anywhere else">
      <form onSubmit={handleSubmit} noValidate className="vstack gap-3">
        {message.text && (
          <div role="alert" className={`alert mb-0 ft-text-sm ${
            message.type === "ok" ? "alert-success" : "alert-danger"
          }`}>
            {message.text}
          </div>
        )}

        <PasswordField label="Current password" name="currentPassword" value={form.currentPassword}
          onChange={handleChange} error={errors.currentPassword} autoComplete="current-password" />
        <PasswordField label="New password" name="newPassword" value={form.newPassword}
          onChange={handleChange} error={errors.newPassword} showStrength autoComplete="new-password" />
        <PasswordField label="Confirm new password" name="confirmPassword" value={form.confirmPassword}
          onChange={handleChange} error={errors.confirmPassword} autoComplete="new-password" />

        <div className="d-flex justify-content-end pt-1">
          <button type="submit" disabled={saving || done} className={BTN_PRIMARY}>
            {saving ? "Saving..." : done ? "Changed ✓" : "Change password"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

export default function SettingsPage() {
  usePageTitle("Settings");
  const { user } = useAuth();
  if (!user) return null;

    return (
    <div className="db" style={{ maxWidth: "46rem" }}>
      <div className="db-head">
        <div>
          <h1 className="db-title">Settings</h1>
          <p className="db-sub">Manage your account</p>
        </div>
      </div>

      <div className="vstack gap-3">
        <VerifyNotice />
        <ProfileForm />
        <PasswordForm />
      </div>
    </div>
  );
}