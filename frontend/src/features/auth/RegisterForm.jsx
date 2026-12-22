import { Link } from "react-router-dom";
import { useState } from "react";
import AuthLayout from "@/components/layout/AuthLayout";
import PasswordField from "@/components/forms/PasswordField";
import TextField from "@/components/forms/TextField";
import { cleanPhone, validateRegister } from "@/lib/validators";
import { registerUser } from "@/services/auth.service";

const INITIAL_FORM = {
  fullName: "",
  email: "",
  phone: "",
  currency: "ETB",
  password: "",
  confirmPassword: "",
  termsAccepted: false,
};

export default function RegisterForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [createdUser, setCreatedUser] = useState(null);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");

    const found = validateRegister(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    const result = await registerUser({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: cleanPhone(form.phone) || null,
      currency: form.currency,
      password: form.password,
      termsAccepted: form.termsAccepted,
    });
    setLoading(false);

    if (result.ok) {
      setCreatedUser(result.data);
      return;
    }
    if (result.status === 409) {
      setErrors({ email: result.data?.message });
      return;
    }
    setErrors(result.data?.errors || {});
    setServerError(result.data?.message || "Something went wrong. Please try again.");
  }

  return (
    <AuthLayout>
      {createdUser ? (
        <div className="rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-soft text-2xl text-green">
            ✓
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold">Check your email</h1>
          <p className="mt-2 text-sm text-muted">
            Welcome, {createdUser.fullName}. We sent a verification link to {createdUser.email}.
            Open it to finish setting up your account.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90"
          >
            Continue to log in
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-line bg-card/80 p-8 backdrop-blur"
        >
          <div>
            <h1 className="font-display text-2xl font-semibold">Create your account</h1>
            <p className="mt-1 text-sm text-muted">Start tracking your money in minutes.</p>
          </div>

          {serverError && (
            <p className="rounded-lg bg-red/15 p-3 text-sm text-red">{serverError}</p>
          )}

          <TextField label="Full name" name="fullName" value={form.fullName}
            onChange={handleChange} error={errors.fullName}
            placeholder="Eyosiyas Hailemichael" autoComplete="name" />

          <TextField label="Email" name="email" type="email" value={form.email}
            onChange={handleChange} error={errors.email}
            placeholder="eyosi@example.com" autoComplete="email" />

          <TextField label="Phone" name="phone" type="tel" value={form.phone}
            onChange={handleChange} error={errors.phone} optional
            hint="Used later for SMS alerts."
            placeholder="0911 22 33 44" autoComplete="tel" />

          <div>
            <label htmlFor="currency"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              Currency
            </label>
            <select id="currency" name="currency" value={form.currency} onChange={handleChange}
              className="w-full rounded-lg border border-line bg-soft px-4 py-3 text-sm outline-none transition focus:border-green">
              <option value="ETB">ETB – Ethiopian Birr</option>
              <option value="USD">USD – US Dollar</option>
              <option value="EUR">EUR – Euro</option>
              <option value="GBP">GBP – British Pound</option>
            </select>
          </div>

          <PasswordField label="Password" name="password" value={form.password}
            onChange={handleChange} error={errors.password} showStrength
            placeholder="At least 8 characters" autoComplete="new-password" />

          <PasswordField label="Confirm password" name="confirmPassword"
            value={form.confirmPassword} onChange={handleChange}
            error={errors.confirmPassword}
            placeholder="Repeat your password" autoComplete="new-password" />

          <div>
            <label className="flex items-start gap-3 text-sm text-muted">
              <input type="checkbox" name="termsAccepted" checked={form.termsAccepted}
                onChange={handleChange} className="mt-0.5 h-4 w-4 accent-green" />
              <span>
                I agree to the{" "}
                <Link to="/terms" target="_blank" className="text-green hover:underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/privacy" target="_blank" className="text-green hover:underline">
                  Privacy Policy
                </Link>
              </span>
            </label>
            {errors.termsAccepted && (
              <p className="mt-1.5 text-xs text-red">{errors.termsAccepted}</p>
            )}
          </div>

          <button type="submit" disabled={loading}
            className="w-full rounded-lg bg-green py-3 font-semibold text-on transition hover:opacity-90 disabled:opacity-50">
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="text-center text-sm text-muted">
            Already have an account?{" "}
            <Link to="/login" className="text-green hover:underline">Log in</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}