"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getDict, detectLocale, type Dictionary } from "@/lib/i18n";
import { getSupabase, isCloudEnabled } from "@/lib/supabase";
import type { Locale, Theme } from "@/lib/types";

interface ProvidersValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: Dictionary;
  theme: Theme;
  setTheme: (t: Theme) => void;
  resolvedTheme: "light" | "dark";
  history: string[];
  addHistory: (q: string) => void;
  clearHistory: () => void;
  user: User | null;
  cloudEnabled: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (v: boolean) => void;
  signOut: () => Promise<void>;
  refreshCloudHistory: () => Promise<void>;
}

const Ctx = createContext<ProvidersValue | null>(null);

const LS_LOCALE = "seekly:locale";
const LS_THEME = "seekly:theme";
const LS_HISTORY = "seekly:history";

export function Providers({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [theme, setThemeState] = useState<Theme>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const cloudEnabled = isCloudEnabled();

  useEffect(() => {
    const savedLocale = localStorage.getItem(LS_LOCALE);
    setLocaleState(savedLocale === "ar" || savedLocale === "en" ? savedLocale : detectLocale());
    const savedTheme = localStorage.getItem(LS_THEME);
    if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
      setThemeState(savedTheme);
    }
    try {
      const savedHistory = JSON.parse(localStorage.getItem(LS_HISTORY) || "[]");
      if (Array.isArray(savedHistory)) setHistory(savedHistory.slice(0, 50));
    } catch {
      // ignore invalid local history
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: "light" | "dark" =
    theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [locale, resolvedTheme]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem(LS_LOCALE, l);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    localStorage.setItem(LS_THEME, t);
  }, []);

  const addHistory = useCallback((q: string) => {
    const clean = q.trim().slice(0, 200);
    if (!clean) return;
    setHistory((prev) => {
      const next = [clean, ...prev.filter((h) => h.toLowerCase() !== clean.toLowerCase())].slice(0, 50);
      localStorage.setItem(LS_HISTORY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.setItem(LS_HISTORY, "[]");
  }, []);

  const refreshCloudHistory = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    try {
      const res = await fetch("/api/history", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { history?: Array<{ query: string }> };
      const cloud = (data.history ?? []).map((r) => r.query).reverse();
      setHistory((local) => {
        const merged = Array.from(new Set([...cloud, ...local])).slice(0, 50);
        localStorage.setItem(LS_HISTORY, JSON.stringify(merged));
        return merged;
      });
    } catch {
      // keep local history
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        void refreshCloudHistory();
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshCloudHistory]);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  }, []);

  const value = useMemo<ProvidersValue>(
    () => ({
      locale,
      setLocale,
      t: getDict(locale),
      theme,
      setTheme,
      resolvedTheme,
      history,
      addHistory,
      clearHistory,
      user,
      cloudEnabled,
      authModalOpen,
      setAuthModalOpen,
      signOut,
      refreshCloudHistory,
    }),
    [
      locale,
      setLocale,
      theme,
      setTheme,
      resolvedTheme,
      history,
      addHistory,
      clearHistory,
      user,
      cloudEnabled,
      authModalOpen,
      signOut,
      refreshCloudHistory,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside Providers");
  return ctx;
}
