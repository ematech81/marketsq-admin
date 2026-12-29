"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api";

export type AdminUser = { id: string; name: string; email: string; role: string; twoFactor?: boolean };

type AuthState = {
  user: AdminUser | null;
  token: string | null;
  loading: boolean;
  // Resolves to false when the account also needs a code from the authenticator app.
  signIn: (email: string, password: string, code?: string) => Promise<boolean>;
  // Carries on with the new sign-in the server issues after a security change.
  replaceToken: (token: string) => Promise<void>;
  signOut: () => void;
};

const TOKEN_KEY = "sm_admin_token";
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const clear = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const load = useCallback(
    async (t: string | null) => {
      if (!t) return clear();
      try {
        const me = await api<{ user: AdminUser }>("/auth/me", { token: t });
        // Only the store owner (admin) and approved vendors may use the dashboard.
        if (me.user.role !== "admin" && me.user.role !== "vendor") return clear();
        setToken(t);
        setUser(me.user);
      } catch {
        clear();
      }
    },
    [clear],
  );

  useEffect(() => {
    // Read the saved token after the first render so server and client markup match.
    (async () => {
      const saved = await Promise.resolve(localStorage.getItem(TOKEN_KEY));
      await load(saved);
      setLoading(false);
    })();
  }, [load]);

  // If you sign in or out in another tab, this tab follows, so every tab always shows the same account.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY) load(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [load]);

  const value: AuthState = {
    user,
    token,
    loading,
    signIn: async (email, password, code) => {
      const res = await api<{ token: string; user: AdminUser; twoFactorRequired?: boolean }>("/auth/login", {
        method: "POST",
        body: { email, password, code },
      });
      if (res.twoFactorRequired) return false;
      if (res.user.role !== "admin" && res.user.role !== "vendor") throw new Error("This dashboard is for the store owner and approved vendors");
      localStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setUser(res.user);
      return true;
    },
    replaceToken: async (next) => {
      localStorage.setItem(TOKEN_KEY, next);
      await load(next);
    },
    signOut: clear,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
