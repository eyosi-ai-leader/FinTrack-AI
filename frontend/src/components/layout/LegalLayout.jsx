import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./LegalLayout.css";

/* Inline icons with fixed width/height so they can never blow up */
function Icon({ size = 16, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}
const ArrowLeft = (p) => (
  <Icon {...p}>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </Icon>
);
const ArrowRight = (p) => (
  <Icon {...p}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </Icon>
);
const ArrowUp = (p) => (
  <Icon {...p}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </Icon>
);
const Shield = (p) => (
  <Icon {...p}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M9 12l2 2 4-4" />
  </Icon>
);
const Calendar = (p) => (
  <Icon {...p}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Icon>
);
const Clock = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </Icon>
);

export default function LegalLayout({ title, updated, sections }) {
  const { pathname } = useLocation();
  const isTerms = pathname.startsWith("/terms");
  const [showTop, setShowTop] = useState(false);

  const readMinutes = useMemo(() => {
    const words = sections
      .flatMap((s) => [s.heading, ...s.body])
      .join(" ")
      .split(/\s+/).length;
    return Math.max(1, Math.round(words / 200));
  }, [sections]);

  useEffect(() => {
    document.title = `${title} | Legal`;
    window.scrollTo(0, 0);
  }, [title]);

  useEffect(() => {
    function onScroll() {
      setShowTop(window.scrollY > 500);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="legal-page">
      <div className="legal-glow" />

      <header className="legal-header">
        <div className="legal-wrap">
          <div className="legal-header-inner">
            <Link to="/register" className="legal-back">
              <ArrowLeft />
              <span>Back to sign up</span>
            </Link>

            <nav className="legal-tabs">
              <Link to="/terms" className={`legal-tab ${isTerms ? "active" : ""}`}>
                Terms
              </Link>
              <Link to="/privacy" className={`legal-tab ${!isTerms ? "active" : ""}`}>
                Privacy
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="legal-wrap" style={{ position: "relative", paddingBottom: 80 }}>
        <div className="legal-hero">
          <span className="legal-badge">
            <Shield size={14} />
            {isTerms ? "Legal agreement" : "Your data & privacy"}
          </span>
          <h1 className="legal-title">{title}</h1>
          <p className="legal-lead">
            {isTerms
              ? "The rules for using your account and our service, written in plain language."
              : "What we collect, why we collect it, and the control you have over your data."}
          </p>
          <div className="legal-meta">
            <span>
              <Calendar size={15} /> Updated {updated}
            </span>
            <span>
              <Clock size={15} /> {readMinutes} min read
            </span>
          </div>
        </div>

        <div className="legal-doc">
          {sections.map((s, i) => (
            <section key={s.heading} className="legal-section">
              <h2>
                <span className="legal-num">{String(i + 1).padStart(2, "0")}</span>
                {s.heading}
              </h2>
              <div className="legal-body">
                {s.body.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="legal-cta">
          <h3>Ready to continue?</h3>
          <p>
            Once you have read this page, go back to the sign-up form and tick the agreement box to
            finish creating your account.
          </p>
          <div className="legal-cta-actions">
            <Link to="/register" className="legal-btn primary">
              <ArrowLeft /> Back to sign up
            </Link>
            <Link to={isTerms ? "/privacy" : "/terms"} className="legal-btn ghost">
              Read {isTerms ? "Privacy Policy" : "Terms of Service"} <ArrowRight />
            </Link>
          </div>
        </div>
      </main>

      <button
        type="button"
        className={`legal-top ${showTop ? "show" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
      >
        <ArrowUp size={20} />
      </button>
    </div>
  );
}