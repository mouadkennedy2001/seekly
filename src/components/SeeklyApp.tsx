"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "./Header";
import { SearchBox } from "./SearchBox";
import { Results } from "./Results";
import { HistoryDrawer } from "./HistoryDrawer";
import { AuthModal } from "./AuthModal";
import { useApp } from "./Providers";
import { getSupabase } from "@/lib/supabase";
import type { SearchCategory, SearchResponse } from "@/lib/types";
import type { InstantAnswer } from "@/lib/search/engine-types";

const VALID: SearchCategory[] = ["web", "images", "news", "videos"];

export function SeeklyApp() {
  const router = useRouter();
  const params = useSearchParams();
  const { locale, t, addHistory, user } = useApp();

  const q = params.get("q") ?? "";
  const rawT = params.get("t") ?? "web";
  const category: SearchCategory = VALID.includes(rawT as SearchCategory) ? (rawT as SearchCategory) : "web";
  const page = Math.max(1, Number.parseInt(params.get("p") ?? "1", 10) || 1);

  const [data, setData] = useState<SearchResponse | null>(null);
  const [instantAnswer, setInstantAnswer] = useState<InstantAnswer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const navigate = useCallback(
    (nextQ: string, nextT: SearchCategory = category, nextP = 1) => {
      const clean = nextQ.trim();
      if (!clean) {
        router.push("/");
        return;
      }
      if (clean && nextP === 1) addHistory(clean);
      const sp = new URLSearchParams({ q: clean });
      if (nextT !== "web") sp.set("t", nextT);
      if (nextP > 1) sp.set("p", String(nextP));
      router.push(`/?${sp.toString()}`);
    },
    [router, category, addHistory]
  );

  useEffect(() => {
    if (!q) {
      setData(null);
      setInstantAnswer(null);
      setError(null);
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(q)}&t=${category}&p=${page}&lang=${locale}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = (await res.json()) as {
          response: SearchResponse;
          instantAnswer?: InstantAnswer | null;
        };
        setData(payload.response);
        setInstantAnswer(payload.instantAnswer ?? null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();

    // Save authenticated user's query to cloud history (best effort)
    if (user) {
      const supabase = getSupabase();
      void supabase?.auth.getSession().then(async ({ data: sessionData }) => {
        const token = sessionData.session?.access_token;
        if (!token) return;
        await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ query: q }),
        }).catch(() => undefined);
      });
    }

    return () => controller.abort();
  }, [q, category, page, locale, user]);

  const home = !q;

  return (
    <div className="min-h-screen flex flex-col">
      <div className="aurora" />
      <Header compact={!home} onOpenHistory={() => setHistoryOpen(true)} />

      <main
        className={`mx-auto w-full flex-1 px-4 sm:px-6 transition-all duration-300 ${
          home ? "max-w-3xl flex flex-col items-center justify-center pt-10 pb-24" : "max-w-4xl pt-6 pb-16"
        }`}
      >
        {home ? (
          <div className="w-full animate-fade-up">
            <div className="text-center mb-8 sm:mb-10">
              <div className="mb-4 flex justify-center">
                <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold pill">
                  <span className="h-2 w-2 rounded-full animate-pulse" style={{ background: "var(--accent)" }} />
                  {t.tagline}
                </div>
              </div>
              <h1 className="text-5xl sm:text-7xl font-black tracking-tight">
                <span className="seekly-gradient-text">seekly</span>
              </h1>
            </div>
            <SearchBox initialQuery="" onSubmit={(val) => navigate(val)} autoFocus />
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {(["web", "images", "news", "videos"] as SearchCategory[]).map((c) => (
                <span
                  key={c}
                  className="pill px-3.5 py-1.5 text-xs font-semibold"
                  style={{ color: "var(--muted)" }}
                >
                  {t[c]}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="max-w-3xl mx-auto">
              <SearchBox initialQuery={q} onSubmit={(val) => navigate(val, category)} />
            </div>
            <div className="mt-6 sm:mt-8">
              <h2 className="text-sm font-semibold" style={{ color: "var(--muted)" }}>
                {t.resultsFor} <span className="font-bold" style={{ color: "var(--text)" }}>“{q}”</span>
              </h2>
            </div>
            <Results
              data={data}
              instantAnswer={instantAnswer}
              loading={loading}
              error={error}
              onSelectCategory={(c) => navigate(q, c, 1)}
              onPageChange={(p) => navigate(q, category, p)}
            />
          </>
        )}
      </main>

      <footer
        className="border-t py-5 text-center text-xs"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        {t.attribution} · <span dir="ltr">Seekly © 2026</span>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onSelect={(val) => navigate(val, category)}
      />
      <AuthModal />
    </div>
  );
}
