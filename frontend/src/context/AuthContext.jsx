import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import { TOKEN_STORAGE_KEY, setUnauthorizedHandler } from "../api/axiosClient";
import { loginRequest } from "../api/authApi";

const USER_STORAGE_KEY = "ems_user";

const AuthContext = createContext(null);

// Read the "exp" claim (seconds since 1970) from a JWT without verifying it.
// Verification happens on the server; the client only uses exp to log the
// user out on time instead of waiting for the next 401.
const getTokenExpiry = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

const isTokenValid = (token) => {
  if (!token) return false;
  const expiry = getTokenExpiry(token);
  return expiry === null || expiry > Date.now();
};

// Load a saved session from localStorage, discarding it if expired.
const loadSession = () => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (!isTokenValid(token)) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    return { token: null, user: null };
  }

  try {
    return { token, user: JSON.parse(localStorage.getItem(USER_STORAGE_KEY)) };
  } catch {
    return { token, user: null };
  }
};

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [session, setSession] = useState(loadSession);

  const login = useCallback(async (credentials) => {
    const data = await loginRequest(credentials);

    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    setSession({ token: data.token, user: data.user });

    return data.user;
  }, []);

  // reason: optional message shown on the login page (e.g. session expired).
  const logout = useCallback(
    (reason) => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      setSession({ token: null, user: null });

      // Remove cached employee data so the next user never sees it.
      queryClient.clear();

      navigate("/login", {
        replace: true,
        state: typeof reason === "string" ? { message: reason } : undefined,
      });
    },
    [navigate, queryClient]
  );

  // Any 401 from the API (expired/invalid token) logs the user out.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Log out automatically when the token's expiry time is reached.
  useEffect(() => {
    if (!session.token) return undefined;

    const expiry = getTokenExpiry(session.token);
    if (!expiry) return undefined;

    const timer = setTimeout(
      () => logout("Your session has expired. Please log in again."),
      Math.max(expiry - Date.now(), 0)
    );

    return () => clearTimeout(timer);
  }, [session.token, logout]);

  // Keep several open tabs in sync. If the token is removed outside this
  // tab (logout in another tab, or deleted in DevTools), log out here too
  // and explain why on the login page.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== TOKEN_STORAGE_KEY) return;

      if (!event.newValue) {
        logout("Your session has ended. Please log in again.");
      } else {
        setSession(loadSession());
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [logout]);

  const value = useMemo(
    () => ({
      token: session.token,
      user: session.user,
      isAuthenticated: Boolean(session.token),
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
};
