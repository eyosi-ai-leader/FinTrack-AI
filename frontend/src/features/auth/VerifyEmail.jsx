import { usePageTitle } from "@/hooks/usePageTitle";
import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import AuthLayout from "@/components/layout/AuthLayout";
import { verifyEmail } from "@/services/auth.service";

export default function VerifyEmail() {
  usePageTitle("Verify email");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  // "loading" -> "success" or "error"
  const [state, setState] = useState(token ? "loading" : "error");
  const [message, setMessage] = useState(token ? "" : "This verification link is missing its token.");
  const started = useRef(false);

  useEffect(() => {
    // The link works only once, so make sure we call the backend only once
    // (in development React runs effects twice)
    if (!token || started.current) return;
    started.current = true;

    verifyEmail(token).then((result) => {
      if (result.ok) {
        setState("success");
      } else {
        setState("error");
        setMessage(result.data?.message || "Something went wrong. Please try again.");
      }
    });
  }, [token]);

  return (
    <AuthLayout>
      <div className="card p-4 text-center">
        {state === "loading" && (
          <>
            <h1 className="font-display fs-4 fw-semibold">Verifying your email…</h1>
            <p className="mt-2 ft-text-sm text-body-secondary">One moment please.</p>
          </>
        )}

        {state === "success" && (
          <>
            <div className="mx-auto d-grid ft-h-14 ft-w-14 place-items-center rounded-4 bg-body-tertiary fs-4 text-success">
              ✓
            </div>
            <h1 className="mt-4 font-display fs-4 fw-semibold">Email verified</h1>
            <p className="mt-2 ft-text-sm text-body-secondary">
              Thank you. Your account is ready, and we sent you a welcome email.
            </p>
            <Link to="/login"
              className="btn btn-success btn-lg fw-semibold mt-4 d-inline-block">
              Continue to log in
            </Link>
          </>
        )}

        {state === "error" && (
          <>
            <div className="mx-auto d-grid ft-h-14 ft-w-14 place-items-center rounded-4 bg-body-tertiary fs-4 text-danger">
              ✕
            </div>
            <h1 className="mt-4 font-display fs-4 fw-semibold">We could not verify your email</h1>
            <p className="mt-2 ft-text-sm text-body-secondary">{message}</p>
            <p className="mt-2 ft-text-sm text-body-secondary">
              Log in and choose “Send the verification email again”, or open Settings once you are in.
            </p>
            <Link to="/login"
              className="btn btn-success btn-lg fw-semibold mt-4 d-inline-block">
              Go to log in
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}