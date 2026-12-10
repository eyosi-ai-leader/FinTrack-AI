"use client";

import { useEffect, useState } from "react";

const THEME_KEY = "fintrack_theme";

// Sun / moon button. The saved choice is applied before the page paints
// by a small script in app/layout.js, so there is no flash.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(null); // null until the page has loaded

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
    setTheme(next);
  }

  const label = theme === "light" ? "Switch to dark mode" : "Switch to light mode";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-card/80 text-base transition hover:bg-soft"
    >
      {theme === "light" ? "☾" : theme === "dark" ? "☀" : "◐"}
    </button>
  );
}