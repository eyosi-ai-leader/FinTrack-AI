const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(\+251|251|0)?[79]\d{8}$/;

// Removes spaces and dashes: "091 122-3344" -> "0911223344"
export function cleanPhone(phone) {
  return phone.replace(/[\s-]/g, "");
}

// Score 0-4: length 8+, length 12+, upper+lower case, number+symbol
export function getPasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;

  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return { score, label: password ? labels[score] : "" };
}

// Returns an object like { email: "message" }. An empty object means the form is valid.
export function validateRegister(form) {
  const errors = {};

  if (form.fullName.trim().length < 2) errors.fullName = "Enter your full name";
  if (!EMAIL_RE.test(form.email.trim())) errors.email = "Enter a valid email address";

  if (form.phone.trim() && !PHONE_RE.test(cleanPhone(form.phone))) {
    errors.phone = "Enter a valid Ethiopian number, e.g. 0911223344";
  }

  if (form.password.length < 8) {
    errors.password = "Use at least 8 characters";
  } else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
    errors.password = "Use both letters and numbers";
  }

  if (form.confirmPassword !== form.password) {
    errors.confirmPassword = "Passwords do not match";
  }

  if (!form.termsAccepted) {
    errors.termsAccepted = "You must accept the terms to continue";
  }

  return errors;
}