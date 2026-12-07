import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, onUnauthorized } from "./api";
import { queryClient } from "./queries";

// Keeps track of who is logged in. The token, user and expiry are saved in
// localStorage so a page refresh doesn't log you out.

const AuthContext = createContext(null);
const KEYS = ["token", "user", "expires_at"];

function clearStorage() {
  KEYS.forEach((key) => localStorage.removeItem(key));
}

function loadSession() {
  try {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const expiresAt = localStorage.getItem("expires_at");
    if (!token || !user) return null;
    if (expiresAt && new Date(expiresAt) <= new Date()) {
      clearStorage(); // the token has expired: log in again
      return null;
    }
    return { token, user };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);
  const [expired, setExpired] = useState(false);

  const logout = useCallback(() => {
    clearStorage();
    queryClient.clear(); // forget cached data, so the next person to log in can't see it
    setSession(null);
  }, []);

  // If any request comes back 401, the token is missing or expired.
  useEffect(() => {
    onUnauthorized(() => {
      setExpired(true);
      logout();
    });
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await api("/auth/login", {
      method: "POST",
      body: { email, password },
      skipAuthRedirect: true, // a wrong password is a 401 too, but not an expired session
    });
    localStorage.setItem("token", res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    localStorage.setItem("expires_at", res.expires_at);
    setExpired(false);
    setSession({ token: res.token, user: res.user });
  }, []);

  const value = useMemo(
    () => ({ user: session?.user ?? null, login, logout, expired }),
    [session, login, logout, expired],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
