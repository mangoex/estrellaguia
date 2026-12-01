import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../utils/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("eg_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem("eg_access_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const [meRes, orgRes] = await Promise.all([
        api.get("/api/auth/me"),
        api.get("/api/organization").catch(() => ({ data: null })),
      ]);
      setUser(meRes.data);
      localStorage.setItem("eg_user", JSON.stringify(meRes.data));
      if (orgRes.data) {
        setOrganization(orgRes.data);
        applyOrgTheme(orgRes.data);
      }
    } catch {
      localStorage.removeItem("eg_access_token");
      localStorage.removeItem("eg_user");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const res = await api.post("/api/auth/login", { email, password });
    const { access_token, user: loggedUser } = res.data;
    localStorage.setItem("eg_access_token", access_token);
    localStorage.setItem("eg_user", JSON.stringify(loggedUser));
    setUser(loggedUser);
    try {
      const orgRes = await api.get("/api/organization");
      setOrganization(orgRes.data);
      applyOrgTheme(orgRes.data);
    } catch {
      // organization optional on login
    }
    return loggedUser;
  };

  const logout = () => {
    localStorage.removeItem("eg_access_token");
    localStorage.removeItem("eg_user");
    setUser(null);
  };

  const refreshOrganization = async () => {
    const orgRes = await api.get("/api/organization");
    setOrganization(orgRes.data);
    applyOrgTheme(orgRes.data);
    return orgRes.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        loading,
        login,
        logout,
        refreshOrganization,
        isAdmin: user?.role === "admin",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function applyOrgTheme(org) {
  if (!org) return;
  const root = document.documentElement;
  if (org.primary_color) {
    root.style.setProperty("--color-primary", org.primary_color);
  }
  if (org.accent_color) {
    root.style.setProperty("--color-accent", org.accent_color);
  }
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
