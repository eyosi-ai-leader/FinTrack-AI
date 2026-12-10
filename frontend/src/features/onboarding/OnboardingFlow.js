"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Logo from "@/components/common/Logo";
import { ONBOARDING_KEY } from "@/lib/constants";

const SLIDES = [
  {
    icon: "↗",
    color: "text-green",
    title: "Know where your money goes",
    text: "Record income and expenses in seconds. Every number you see comes live from your own account, never from a sample.",
    points: ["Add, edit and delete in one tap", "Organized by category", "Always up to date"],
  },
  {
    icon: "◎",
    color: "text-amber",
    title: "Budgets and goals that keep you on track",
    text: "Set a limit for each category and get a warning before you reach it. Save toward goals and watch the progress grow.",
    points: ["One budget per category", "Early warning before you overspend", "Savings goals with a target date"],
  },
  {
    icon: "▤",
    color: "text-blue",
    title: "See the full picture",
    text: "Reports turn your records into clear totals for any month, so you can understand your habits and decide what to change.",
    points: ["Monthly income vs expenses", "Spending by category", "Your data stays private to you"],
  },
];

export default function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const slide = SLIDES[step];
  const isFirst = step === 0;
  const isLast = step === SLIDES.length - 1;

  // Remember that this browser has seen the intro, then go to another page
  function finish(path) {
    try {
      localStorage.setItem(ONBOARDING_KEY, "true");
    } catch {}
    router.push(path);
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          <button
            onClick={() => finish("/register")}
            className="text-sm text-muted transition hover:text-ink"
          >
            Skip
          </button>
        </div>

        <section className="rounded-2xl border border-line bg-card/80 p-8 backdrop-blur">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            Step {step + 1} of {SLIDES.length}
          </p>

          <div
            className={`mt-5 grid h-14 w-14 place-items-center rounded-2xl bg-soft text-2xl ${slide.color}`}
          >
            {slide.icon}
          </div>

          <h1 className="mt-5 font-display text-3xl font-semibold leading-tight">
            {slide.title}
          </h1>
          <p className="mt-3 text-muted">{slide.text}</p>

          <ul className="mt-5 space-y-2">
            {slide.points.map((point) => (
              <li key={point} className="flex items-center gap-2 text-sm">
                <span className="text-green">✓</span>
                {point}
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6 flex items-center justify-center gap-2">
          {SLIDES.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === step ? "w-8 bg-green" : "w-2 bg-line"
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setStep(step - 1)}
            className={`rounded-lg border border-line px-5 py-3 text-sm transition hover:bg-soft ${
              isFirst ? "invisible" : ""
            }`}
          >
            Back
          </button>

          {isLast ? (
            <button
              onClick={() => finish("/register")}
              className="rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90"
            >
              Get started
            </button>
          ) : (
            <button
              onClick={() => setStep(step + 1)}
              className="rounded-lg bg-green px-6 py-3 font-semibold text-on transition hover:opacity-90"
            >
              Next
            </button>
          )}
        </div>

        {isLast && (
          <p className="mt-5 text-center text-sm text-muted">
            Already have an account?{" "}
            <button onClick={() => finish("/login")} className="text-green hover:underline">
              Log in
            </button>
          </p>
        )}
      </div>
    </main>
  );
}