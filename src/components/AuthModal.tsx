"use client";

import React, { useState } from "react";
import { X, Mail } from "lucide-react";
import { useApp } from "./Providers";
import { getSupabase } from "@/lib/supabase";

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, t, cloudEnabled, locale } = useApp();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  if (!authModalOpen) return null;
  const supabase = getSupabase();
  const close = () => {
    setAuthModalOpen(false);
    setError(null);
    setSent(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    try {
      if (mode === "signup") {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined },
        });
        if (err) throw err;
        setSent(true);
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        close();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const oauth = async (provider: "github" | "google") => {
    if (!supabase) return;
    setError(null);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: typeof window !== "undefined" ? window.location.origin : undefined },
    });
    if (err) setError(err.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50" onClick={close} />
      <div
        className="relative z-10 w-full max-w-md card p-6 sm:p-7 shadow-2xl animate-fade-up"
        style={{ background: "var(--surface)" }}
      >
        <button type="button" onClick={close} className="pill p-2 absolute top-4 end-4" aria-label={t.close}>
          <X size={16} />
        </button>

        <h2 className="text-2xl font-black seekly-gradient-text">
          {mode === "signin" ? t.signIn : t.signUp}
        </h2>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {t.savedHistory}
        </p>

        {!cloudEnabled ? (
          <div className="mt-5 rounded-xl p-4 text-sm" style={{ background: "var(--accent-soft)" }}>
            Cloud auth is not configured yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to enable account sync. Local history still works.
          </div>
        ) : sent ? (
          <div className="mt-5 rounded-xl p-4 text-sm" style={{ background: "var(--accent-soft)" }}>
            Check your inbox for a confirmation link.
          </div>
        ) : (
          <>
            <form onSubmit={submit} className="mt-5 space-y-3">
              <label className="block text-sm font-medium">
                {t.email}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                  style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
                />
              </label>
              <label className="block text-sm font-medium">
                {t.password}
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                  style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
                />
              </label>
              {error && <p className="text-xs text-red-500">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full py-2.5 font-bold text-white text-sm disabled:opacity-60"
                style={{ background: "linear-gradient(90deg,#1ed760,#00c4b4)" }}
              >
                <Mail size={15} className="inline me-2" />
                {mode === "signin" ? t.signIn : t.signUp}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs" style={{ color: "var(--muted)" }}>
              <span className="h-px flex-1" style={{ background: "var(--border)" }} />
              {t.orContinueWith}
              <span className="h-px flex-1" style={{ background: "var(--border)" }} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => void oauth("github")} className="pill py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z"/></svg> GitHub
              </button>
              <button type="button" onClick={() => void oauth("google")} className="pill py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2">
                <span className="font-bold">G</span> Google
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
              className="mt-5 w-full text-center text-xs font-semibold hover:underline"
              style={{ color: "var(--accent)" }}
            >
              {mode === "signin" ? t.signUp : t.signIn} →
            </button>
          </>
        )}
        <p className="mt-4 text-center text-[11px]" style={{ color: "var(--muted)" }} dir="ltr">
          Seekly · {locale.toUpperCase()}
        </p>
      </div>
    </div>
  );
}
