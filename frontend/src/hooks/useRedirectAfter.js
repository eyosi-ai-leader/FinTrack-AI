import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

// Returns a function. Call it after a successful save and the user is sent to
// `path` once `delay` milliseconds have passed (long enough to read the message).
export function useRedirectAfter(path = "/dashboard", delay = 2500) {
  const navigate = useNavigate();
  const timer = useRef(null);

  // If the user leaves the page by themselves, cancel the redirect
  useEffect(() => () => clearTimeout(timer.current), []);

  return useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(path), delay);
  }, [navigate, path, delay]);
}
