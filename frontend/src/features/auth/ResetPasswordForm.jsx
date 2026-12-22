import { usePageTitle } from "@/hooks/usePageTitle";
import { Link, useSearchParams } from "react-router-dom";
import { useState } from "react";
import PasswordField from "@/components/forms/PasswordField";
import AuthLayout from "@/components/layout/AuthLayout";
import { resetPassword } from "@/services/auth.service";

export default function ResetPasswordForm() {
  usePageTitle("Reset password");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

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
        <div className="card p-4 text-center">
          <h1 className="font-display fs-4 fw-semibold">This link is not valid</h1>
          <p className="mt-2 ft-text-sm text-body-secondary">Request a new password reset link to continue.</p>
          <Link to="/forgot-password"
            className="btn btn-success btn-lg fw-semibold mt-4 d-inline-block">
            Request a new link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {done ? (
        <div className="card p-4 text-center">
          <div className="mx-auto d-grid ft-h-14 ft-w-14 place-items-center rounded-4 bg-body-tertiary fs-4 text-success">
            ✓
          </div>
          <h1 className="mt-4 font-display fs-4 fw-semibold">Password updated</h1>
          <p className="mt-2 ft-text-sm text-body-secondary">You can now log in with your new password.</p>
          <Link to="/login"
            className="btn btn-success btn-lg fw-semibold mt-4 d-inline-block">
            Continue to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate
          className="card vstack gap-3 p-4">
          <div>
            <h1 className="font-display fs-4 fw-semibold">Choose a new password</h1>
            <p className="mt-1 ft-text-sm text-body-secondary">Use at least 8 characters with letters and numbers.</p>
          </div>

          {serverError && (
            <div className="alert alert-danger ft-text-sm mb-0">
              <p>{serverError}</p>
              <Link to="/forgot-password" className="mt-2 d-inline-block fw-semibold text-decoration-underline">
                Request a new link
              </Link>
            </div>
          )}

          <PasswordField label="New password" name="newPassword" value={form.newPassword}
            onChange={handleChange} error={errors.newPassword} showStrength autoComplete="new-password" />
          <PasswordField label="Confirm new password" name="confirmPassword" value={form.confirmPassword}
            onChange={handleChange} error={errors.confirmPassword} autoComplete="new-password" />

          <button type="submit" disabled={submitting}
            className="btn btn-success btn-lg fw-semibold w-100">
            {submitting ? "Saving..." : "Update password"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}