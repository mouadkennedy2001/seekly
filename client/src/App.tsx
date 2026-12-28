import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Route, Routes, useLocation, useSearchParams } from "react-router-dom";
import { Providers, useApp } from "@/components/Providers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SearchBox } from "@/components/SearchBox";
import { Results } from "@/components/Results";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import { AuthModal } from "@/components/AuthModal";
import { HomePage } from "@/pages/HomePage";
import { InfoPage } from "@/pages/InfoPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { fetchSearch, saveCloudHistory } from "@/lib/api";
import { prefersReducedMotion } from "@/lib/useGsap";
import type { SearchCategory, SearchPayload } from "@/lib/types";

const CATEGORIES: SearchCategory[] = ["web", "images", "news", "videos"];

function parseCategory(raw: string | null): SearchCategory {
  return CATEGORIES.includes(raw as SearchCategory) ? (raw as SearchCategory) : "web";
}

function parsePage(raw: string | null): number {
  const n = Number.parseInt(raw ?? "1", 10);
  return Number.isFinite(n) && n >= 1 && n <= 20 ? n : 1;
}

function SeeklyApp() {
  const { locale, t, addHistory, accessToken } = useApp();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get("q")?.trim() ?? "";
  const category = parseCategory(searchParams.get("t"));
  const page = parsePage(searchParams.get("p"));
  const showingResults = location.pathname === "/" && query.length > 0;

  const [payload, setPayload] = useState<SearchPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);

  const navigateSearch = useCallback(
    (q: string, nextCategory: SearchCategory = "web", nextPage = 1) => {
      const clean = q.trim().slice(0, 200);
      if (!clean) return;
      const sp = new URLSearchParams();
      sp.set("q", clean);
      if (nextCategory !== "web") sp.set("t", nextCategory);
      if (nextPage > 1) sp.set("p", String(nextPage));
      setSearchParams(sp);
      addHistory(clean);
      if (accessToken) {
        void saveCloudHistory(accessToken, clean, locale).catch(() => undefined);
      }
      setRefresh((r) => r + 1);
    },
    [setSearchParams, addHistory, accessToken, locale]
  );

  useEffect(() => {
    if (!showingResults) {
      setPayload(null);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchSearch({ query, category, page, lang: locale, signal: controller.signal })
      .then((data) => {
        setPayload(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Request failed");
        setLoading(false);
      });
    return () => controller.abort();
  }, [showingResults, query, category, page, locale, refresh]);

  useEffect(() => {
    document.title = showingResults
      ? `${query} — Seekly`
      : "Seekly — Search freely, privately";
  }, [showingResults, query]);

  const onPageChange = (nextPage: number) => {
    navigateSearch(query, category, nextPage);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const onSelectCategory = (nextCategory: SearchCategory) => {
    navigateSearch(query, nextCategory, 1);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <div className="flex min-h-screen flex-col" style={{ background: "var(--bg)", color: "var(--text)" }}>
      <Header compact={showingResults || location.pathname !== "/"} onOpenHistory={() => setHistoryOpen(true)} />

      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              showingResults ? (
                <div className="mx-auto max-w-page px-4 pb-24 pt-8 sm:px-6">
                  <div className="mx-auto max-w-3xl">
                    <SearchBox initialQuery={query} onSubmit={(q) => navigateSearch(q, category, 1)} />
                    <p className="mono mt-5" style={{ color: "var(--muted)" }}>
                      {t.resultsFor}: <strong style={{ color: "var(--text)" }}>{query}</strong>
                    </p>
                  </div>
                  <Results
                    data={payload?.response ?? null}
                    instantAnswer={payload?.instantAnswer}
                    loading={loading}
                    error={error}
                    onSelectCategory={onSelectCategory}
                    onPageChange={onPageChange}
                  />
                </div>
              ) : (
                <HomePage onSearch={(q, c) => navigateSearch(q, c ?? "web", 1)} />
              )
            }
          />
          <Route path="/about" element={<InfoPage kind="about" />} />
          <Route path="/privacy" element={<InfoPage kind="privacy" />} />
          <Route path="/security" element={<InfoPage kind="security" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
      <HistoryDrawer open={historyOpen} onClose={() => setHistoryOpen(false)} onSelect={(q) => navigateSearch(q, category, 1)} />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Providers>
        <SeeklyApp />
      </Providers>
    </BrowserRouter>
  );
}
