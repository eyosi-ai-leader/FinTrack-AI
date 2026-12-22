import { usePageTitle } from "@/hooks/usePageTitle";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import Logo from "@/components/common/Logo";
import { ONBOARDING_KEY } from "@/lib/constants";

const SLIDES = [
  {
    icon: "↗",
    color: "text-success",
    title: "Know where your money goes",
    text: "Record income and expenses in seconds. Every number you see comes live from your own account, never from a sample.",
    points: ["Add, edit and delete in one tap", "Organized by category", "Always up to date"],
  },
  {
    icon: "◎",
    color: "text-warning",
    title: "Budgets and goals that keep you on track",
    text: "Set a limit for each category and get a warning before you reach it. Save toward goals and watch the progress grow.",
    points: ["One budget per category", "Early warning before you overspend", "Savings goals with a target date"],
  },
  {
    icon: "▤",
    color: "text-primary",
    title: "See the full picture",
    text: "Reports turn your records into clear totals for any month, so you can understand your habits and decide what to change.",
    points: ["Monthly income vs expenses", "Spending by category", "Your data stays private to you"],
  },
];

export default function OnboardingFlow() {
  usePageTitle("Welcome");
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  const slide = SLIDES[step];
  const isFirst = step === 0;
  const isLast = step === SLIDES.length - 1;

  // Remember that this browser has seen the intro, then go to another page
  function finish(path) {
    try {
      localStorage.setItem(ONBOARDING_KEY, "true");
    } catch {}
    navigate(path);
  }

  return (
    <main className="d-flex min-vh-100 align-items-center justify-content-center p-4">
      <div className="w-100 ft-maxw-lg">
        <div className="mb-4 d-flex align-items-center justify-content-between">
          <Logo />
          <button
            onClick={() => finish("/register")}
            className="ft-text-sm text-body-secondary ft-transition ft-hover-ink"
          >
            Skip
          </button>
        </div>

        <section className="card p-4">
          <p className="label-mono">
            Step {step + 1} of {SLIDES.length}
          </p>

          <div
            className={`mt-4 d-grid ft-h-14 ft-w-14 place-items-center rounded-4 bg-body-tertiary fs-4 ${slide.color}`}
          >
            {slide.icon}
          </div>

          <h1 className="mt-4 font-display fs-3 fw-semibold lh-sm">
            {slide.title}
          </h1>
          <p className="mt-3 text-body-secondary">{slide.text}</p>

          <ul className="mt-4 vstack gap-2">
            {slide.points.map((point) => (
              <li key={point} className="d-flex align-items-center gap-2 ft-text-sm">
                <span className="text-success">✓</span>
                {point}
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-4 d-flex align-items-center justify-content-center gap-2">
          {SLIDES.map((_, i) => (
            <span
              key={i}
              className={`ft-h-2 rounded-pill ft-transition ${
                i === step ? "ft-w-8 bg-success" : "ft-w-2 ft-bg-line"
              }`}
            />
          ))}
        </div>

        <div className="mt-4 d-flex align-items-center justify-content-between">
          <button
            onClick={() => setStep(step - 1)}
            className={`btn btn-outline-secondary ${
              isFirst ? "invisible" : ""
            }`}
          >
            Back
          </button>

          {isLast ? (
            <button
              onClick={() => finish("/register")}
              className="btn btn-success btn-lg fw-semibold"
            >
              Get started
            </button>
          ) : (
            <button
              onClick={() => setStep(step + 1)}
              className="btn btn-success btn-lg fw-semibold"
            >
              Next
            </button>
          )}
        </div>

        {isLast && (
          <p className="mt-4 text-center ft-text-sm text-body-secondary">
            Already have an account?{" "}
            <button onClick={() => finish("/login")} className="text-success text-decoration-none ft-hover-underline">
              Log in
            </button>
          </p>
        )}
      </div>
    </main>
  );
}