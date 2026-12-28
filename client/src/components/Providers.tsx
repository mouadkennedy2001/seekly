import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getDict, detectLocale, type Dictionary } from "@/lib/i18n";
import { getSupabase, isCloudEnabled } from "@/lib/supabase";
import { clearCloudHistory, fetchCloudHistory } from "@/lib/api";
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
  clearHistory: () => Promise<void>;
  clearAllLocalData: () => Promise<void>;
  user: User | null;
  accessToken: string | null;
  cloudEnabled: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (v: boolean) => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<ProvidersValue | null>(null);

const LS_LOCALE = "seekly:locale";
const LS_THEME = "seekly:theme";
const LS_HISTORY = "seekly:history";

function readHistory(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_HISTORY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((q): q is string => typeof q === "string").slice(0, 50);
  } catch {
    return [];
  }
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [theme, setThemeState] = useState<Theme>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const cloudEnabled = isCloudEnabled();

  useEffect(() => {
    const savedLocale = localStorage.getItem(LS_LOCALE);
    setLocaleState(savedLocale === "ar" || savedLocale === "en" ? savedLocale : detectLocale());
    const savedTheme = localStorage.getItem(LS_THEME);
    if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
      setThemeState(savedTheme);
    }
    setHistory(readHistory());
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: "light" | "dark" = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [locale, resolvedTheme]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(LS_LOCALE, l);
    } catch {
      // storage unavailable (private browsing)
    }
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    try {
      localStorage.setItem(LS_THEME, t);
    } catch {
      // storage unavailable
    }
  }, []);

  const addHistory = useCallback((q: string) => {
    const clean = q.trim().slice(0, 200);
    if (!clean) return;
    setHistory((prev) => {
      const next = [clean, ...prev.filter((h) => h.toLowerCase() !== clean.toLowerCase())].slice(0, 50);
      try {
        localStorage.setItem(LS_HISTORY, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    setHistory([]);
    try {
      localStorage.removeItem(LS_HISTORY);
    } catch {
      // ignore
    }
    if (accessToken) {
      await clearCloudHistory(accessToken).catch(() => undefined);
    }
  }, [accessToken]);

  const clearAllLocalData = useCallback(async () => {
    if (accessToken) await clearCloudHistory(accessToken).catch(() => undefined);
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("seekly:"))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
    setHistory([]);
    setLocaleState(detectLocale());
    setThemeState("system");
  }, [accessToken]);

  const refreshCloudHistory = useCallback(async (token: string) => {
    try {
      const { history: cloud } = await fetchCloudHistory(token);
      const queries = cloud.map((r) => r.query).reverse();
      setHistory((local) => {
        const merged = Array.from(new Set([...queries, ...local])).slice(0, 50);
        try {
          localStorage.setItem(LS_HISTORY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    } catch {
      // keep local history
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    Promise.all([supabase.auth.getUser(), supabase.auth.getSession()]).then(([userResult, sessionResult]) => {
      const verifiedUser = userResult.data.user ?? null;
      const token = verifiedUser ? (sessionResult.data.session?.access_token ?? null) : null;
      setUser(verifiedUser);
      setAccessToken(token);
      if (token) void refreshCloudHistory(token);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAccessToken(session?.access_token ?? null);
      if (session?.access_token) void refreshCloudHistory(session.access_token);
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshCloudHistory]);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setAccessToken(null);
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
      clearAllLocalData,
      user,
      accessToken,
      cloudEnabled,
      authModalOpen,
      setAuthModalOpen,
      signOut,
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
      clearAllLocalData,
      user,
      accessToken,
      cloudEnabled,
      authModalOpen,
      signOut,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): ProvidersValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside Providers");
  return ctx;
}
