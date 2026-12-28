import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { X, Mail, ShieldCheck } from "lucide-react";
import { useApp } from "./Providers";
import { getSupabase } from "@/lib/supabase";
import { prefersReducedMotion } from "@/lib/useGsap";

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, t, cloudEnabled, locale } = useApp();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authModalOpen || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      gsap.fromTo(
        panelRef.current,
        { opacity: 0, scale: 0.96, y: 12 },
        { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: "power2.out" }
      );
    });
    return () => ctx.revert();
  }, [authModalOpen]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authModalOpen]);

  if (!authModalOpen) return null;
  const supabase = getSupabase();

  const requestClose = () => {
    if (prefersReducedMotion() || !panelRef.current) {
      setAuthModalOpen(false);
      setError(null);
      setSent(false);
      return;
    }
    gsap.to(panelRef.current, {
      opacity: 0,
      scale: 0.97,
      duration: 0.18,
      onComplete: () => {
        setAuthModalOpen(false);
        setError(null);
        setSent(false);
      },
    });
    gsap.to(backdropRef.current, { opacity: 0, duration: 0.18 });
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
          options: { emailRedirectTo: window.location.origin },
        });
        if (err) throw err;
        setSent(true);
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        setPassword("");
        requestClose();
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
      options: { redirectTo: window.location.origin },
    });
    if (err) setError(err.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div ref={backdropRef} className="absolute inset-0" style={{ background: "var(--overlay)" }} onClick={requestClose} />
      <div
        ref={panelRef}
        className="card relative z-10 w-full max-w-md p-6 sm:p-7"
        style={{ background: "var(--surface)" }}
      >
        <button type="button" onClick={requestClose} className="btn-ghost absolute end-4 top-4" aria-label={t.close}>
          <X size={16} />
        </button>

        <h2 className="text-2xl font-medium">{mode === "signin" ? t.signIn : t.signUp}</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {t.savedHistory}
        </p>

        {!cloudEnabled ? (
          <div className="mt-5 rounded-card p-4 text-sm" style={{ background: "var(--surface-2)" }}>
            {t.cloudAuthUnavailable}
          </div>
        ) : sent ? (
          <div className="mt-5 rounded-card p-4 text-sm" style={{ background: "var(--surface-2)" }}>
            {t.checkInbox}
          </div>
        ) : (
          <>
            <form onSubmit={submit} className="mt-5 space-y-3">
              <label className="block text-sm font-medium">
                {t.email}
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-btn px-3.5 py-2.5 text-sm outline-none"
                  style={{ background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text)" }}
                />
              </label>
              <label className="block text-sm font-medium">
                {t.password}
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-btn px-3.5 py-2.5 text-sm outline-none"
                  style={{ background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text)" }}
                />
              </label>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
                <Mail size={15} />
                {mode === "signin" ? t.signIn : t.signUp}
              </button>
            </form>

            <div className="mono my-4 flex items-center gap-3" style={{ color: "var(--muted)" }}>
              <span className="h-px flex-1" style={{ background: "var(--border)" }} />
              {t.orContinueWith}
              <span className="h-px flex-1" style={{ background: "var(--border)" }} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => void oauth("github")} className="btn-outline py-2.5 text-sm">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" />
                </svg>
                GitHub
              </button>
              <button type="button" onClick={() => void oauth("google")} className="btn-outline py-2.5 text-sm">
                <span className="font-bold">G</span> Google
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
              className="mt-5 w-full text-center text-[13px] font-medium hover:underline"
              style={{ color: "var(--accent-strong)" }}
            >
              {mode === "signin" ? t.signUp : t.signIn} →
            </button>
          </>
        )}
        <p className="mono mt-4 flex items-center justify-center gap-1.5" style={{ color: "var(--muted)" }}>
          <ShieldCheck size={13} style={{ color: "var(--accent-strong)" }} />
          Seekly · {locale.toUpperCase()}
        </p>
      </div>
    </div>
  );
}
