"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AuthLayout from "@/components/layout/AuthLayout";
import { verifyEmail } from "@/services/auth.service";

export default function VerifyEmail() {
  const token = useSearchParams().get("token");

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
      <div className="rounded-2xl border border-line bg-card/80 p-8 text-center backdrop-blur">
        {state === "loading" && (
          <>
            <h1 className="font-display text-2xl font-semibold">Verifying your email…</h1>
            <p className="mt-2 text-sm text-muted">One moment please.</p>
          </>
        )}

        {state === "success" && (
          <>
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-soft text-2xl text-green">
              ✓
            </div>
            <h1 className="mt-5 font-display text-2xl font-semibold">Email verified</h1>
            <p className="mt-2 text-sm text-muted">
              Thank you. Your account is ready, and we sent you a welcome email.
            </p>
            <Link href="/login"
              className="mt-6 inline-block rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90">
              Continue to log in
            </Link>
          </>
        )}

        {state === "error" && (
          <>
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-soft text-2xl text-red">
              ✕
            </div>
            <h1 className="mt-5 font-display text-2xl font-semibold">We could not verify your email</h1>
            <p className="mt-2 text-sm text-muted">{message}</p>
            <p className="mt-2 text-sm text-muted">
              Log in and choose “Send the verification email again”, or open Settings once you are in.
            </p>
            <Link href="/login"
              className="mt-6 inline-block rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90">
              Go to log in
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}