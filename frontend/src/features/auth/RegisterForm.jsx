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
        <div className="card p-4 p-sm-5 w-100 text-center align-items-center">
          <div className="d-grid place-items-center ft-h-14 ft-w-14 rounded-4 bg-body-tertiary fs-4 text-success">
            ✓
          </div>
          <h1 className="mt-4 font-display fs-4 fw-semibold">Check your email</h1>
          <p className="mt-2 ft-text-sm text-muted">
            Welcome, {createdUser.fullName}. We sent a verification link to {createdUser.email}.
            Open it to finish setting up your account.
          </p>
          <Link to="/login" className="btn btn-success fw-semibold mt-4">
            Continue to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="card p-4 p-sm-5 gap-3 w-100">
          <div>
            <h1 className="font-display fs-4 fw-semibold">Create your account</h1>
            <p className="mt-1 ft-text-sm text-muted">Start tracking your money in minutes.</p>
          </div>

          {serverError && (
            <p className="alert alert-danger mb-0 ft-text-sm">{serverError}</p>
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
            <label htmlFor="currency" className="label-mono d-block mb-1">
              Currency
            </label>
            <select id="currency" name="currency" value={form.currency}
              onChange={handleChange} className="form-select">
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
            <div className="form-check ft-text-sm">
              <input id="termsAccepted" type="checkbox" name="termsAccepted"
                checked={form.termsAccepted} onChange={handleChange}
                className="form-check-input" />
              <label htmlFor="termsAccepted" className="form-check-label text-muted">
                I agree to the{" "}
                <Link to="/terms" target="_blank" className="ft-link">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/privacy" target="_blank" className="ft-link">
                  Privacy Policy
                </Link>
              </label>
            </div>
            {errors.termsAccepted && (
              <p className="mt-1 ft-text-xs text-danger">{errors.termsAccepted}</p>
            )}
          </div>

          <button type="submit" disabled={loading}
            className="btn btn-success btn-lg w-100 fw-semibold">
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="text-center ft-text-sm text-muted">
            Already have an account?{" "}
            <Link to="/login" className="ft-link">Log in</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}