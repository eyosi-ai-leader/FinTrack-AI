import { useNavigate } from "react-router-dom";
import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { TOKEN_KEY } from "@/lib/constants";
import { getCurrentUser, loginUser } from "@/services/auth.service";

export const AuthContext = createContext(null);

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {}
}
function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know if someone is logged in

  // On page load: if a token is saved, ask the backend who it belongs to
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const saved = readToken();
      if (!saved) {
        setLoading(false);
        return;
      }

      const result = await getCurrentUser(saved);
      if (cancelled) return;

      if (result.ok) {
        setToken(saved);
        setUser(result.data);
      } else if (result.status === 401 || result.status === 403) {
        clearToken(); // token expired or invalid
      }
      setLoading(false);
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const result = await loginUser(credentials);
    if (result.ok) {
      saveToken(result.data.accessToken);
      setToken(result.data.accessToken);
      setUser(result.data.user);
    }
    return result; // the form decides what to show on failure
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setToken(null);
    setUser(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  // NEW: lets the Settings page refresh the user after a profile change
  const updateUser = useCallback((newUser) => setUser(newUser), []);

  const value = useMemo(
    () => ({ user, token, loading, isAuthenticated: Boolean(user), login, logout, updateUser }),
    [user, token, loading, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}