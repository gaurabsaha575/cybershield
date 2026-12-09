"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { SupportedLocale, UserRole } from "@cybershield/shared";
import { apiFetch } from "@/lib/api";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  language: SupportedLocale;
  emailVerifiedAt: string | null;
  leaderboardOptIn: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  logout: async () => {},
});

interface A11yContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  largeText: boolean;
  toggleLargeText: () => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  locale: SupportedLocale;
  setLocale: (loc: SupportedLocale) => void;
}

const A11yContext = createContext<A11yContextValue>({
  theme: "light",
  toggleTheme: () => {},
  largeText: false,
  toggleLargeText: () => {},
  highContrast: false,
  toggleHighContrast: () => {},
  locale: "en",
  setLocale: () => {},
});

interface ToastItem {
  id: string;
  title: string;
  type: "success" | "error" | "info";
}

const ToastContext = createContext<{
  toast: (title: string, type?: "success" | "error" | "info") => void;
}>({ toast: () => {} });

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [locale, setLocaleState] = useState<SupportedLocale>("en");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [coldStart, setColdStart] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ active: boolean }>).detail;
      setColdStart(Boolean(detail?.active));
    };
    window.addEventListener("cs-cold-start", handler);
    return () => window.removeEventListener("cs-cold-start", handler);
  }, []);

  const toast = useCallback((title: string, type: "success" | "error" | "info" = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, title, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AuthUser }>("/api/auth/me", {}, true);
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      toast("Signed out", "info");
    }
  }, [toast]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const savedTheme = localStorage.getItem("cs_theme") as "light" | "dark" | null;
    const savedLarge = localStorage.getItem("cs_large_text") === "true";
    const savedContrast = localStorage.getItem("cs_high_contrast") === "true";
    const savedLocale = localStorage.getItem("cs_locale") as SupportedLocale | null;

    if (savedTheme === "dark") setTheme("dark");
    if (savedLarge) setLargeText(true);
    if (savedContrast) setHighContrast(true);
    if (savedLocale && ["en", "hi", "kn"].includes(savedLocale)) {
      setLocaleState(savedLocale);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("large-text", largeText);
    root.classList.toggle("high-contrast", highContrast);
    root.lang = locale;
    localStorage.setItem("cs_theme", theme);
    localStorage.setItem("cs_large_text", String(largeText));
    localStorage.setItem("cs_high_contrast", String(highContrast));
  }, [theme, largeText, highContrast, locale]);

  const setLocale = useCallback((loc: SupportedLocale) => {
    setLocaleState(loc);
    localStorage.setItem("cs_locale", loc);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>
      <A11yContext.Provider
        value={{
          theme,
          toggleTheme: () => setTheme((t) => (t === "light" ? "dark" : "light")),
          largeText,
          toggleLargeText: () => setLargeText((v) => !v),
          highContrast,
          toggleHighContrast: () => setHighContrast((v) => !v),
          locale,
          setLocale,
        }}
      >
        <ToastContext.Provider value={{ toast }}>
          {coldStart && (
            <div
              role="status"
              aria-live="polite"
              className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-950 shadow-lg dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
            >
              Waking up the server, this can take up to a minute...
            </div>
          )}
          {children}
          <div
            aria-live="polite"
            className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                role="status"
                className={`rounded-lg border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur ${
                  t.type === "error"
                    ? "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
                    : t.type === "success"
                    ? "border-green-300 bg-green-50 text-green-900 dark:border-green-800 dark:bg-green-950 dark:text-green-100"
                    : "border-border bg-card text-card-foreground"
                }`}
              >
                {t.title}
              </div>
            ))}
          </div>
        </ToastContext.Provider>
      </A11yContext.Provider>
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
export const useA11y = () => useContext(A11yContext);
export const useToast = () => useContext(ToastContext);
