import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { apiFetch } from "../utils/api";

const AuthContext = createContext(null);

const AUTH_ROUTE_PREFIXES = [
  "/admin",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/dashboard",
  "/profile",
  "/account",
];

export function AuthProvider({ children }) {
  const location = useLocation();
  const needsAuthCheck = AUTH_ROUTE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => needsAuthCheck);
  const checkedRef = useRef(false);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch("/api/auth/me", { method: "GET" });
      setUser(data?.user || null);
      return data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      checkedRef.current = true;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    if (needsAuthCheck && !checkedRef.current) {
      refreshUser();
    }
  }, [needsAuthCheck, refreshUser]);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Still clear client session even if network fails
    } finally {
      setUser(null);
      checkedRef.current = true;
      try {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      } catch {
        // Ignore
      }
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      setUser,
      loading: needsAuthCheck ? loading : false,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === "ADMIN",
      isUser: user?.role === "USER",
      refreshUser,
      logout,
    }),
    [user, loading, needsAuthCheck, refreshUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
