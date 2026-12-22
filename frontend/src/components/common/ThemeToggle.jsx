import { useEffect, useState } from "react";

const THEME_KEY = "fintrack_theme";

// Sun / moon button. The saved choice is applied before the page paints
// by a small script in index.html, so there is no flash.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(null); // null until the page has loaded

  useEffect(() => {
    setTheme(document.documentElement.dataset.bsTheme === "light" ? "light" : "dark");
  }, []);

  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.bsTheme = next;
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
      className="d-grid ft-h-9 ft-w-9 place-items-center rounded-3 border ft-bg-card fs-6 ft-transition ft-hover-soft"
    >
      {theme === "light" ? "☾" : theme === "dark" ? "☀" : "◐"}
    </button>
  );
}