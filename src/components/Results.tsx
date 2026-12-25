"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  Globe,
  Image as ImageIcon,
  Newspaper,
  PlayCircle,
  SearchX,
  ExternalLink,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { useApp } from "./Providers";
import type {
  ImageResult,
  InstantAnswer,
  NewsResult,
  SearchCategory,
  SearchResponse,
  VideoResult,
  WebResult,
} from "@/lib/search/engine-types";

export const TABS: Array<{ key: SearchCategory; icon: LucideIcon }> = [
  { key: "web", icon: Globe },
  { key: "images", icon: ImageIcon },
  { key: "news", icon: Newspaper },
  { key: "videos", icon: PlayCircle },
];

function Domain({ url, source }: { url: string; source?: string }) {
  let host = source;
  try {
    host = host || new URL(url).hostname.replace(/^www\./, "");
  } catch {
    host = host || url;
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: "var(--muted)" }}>
      <span
        className="inline-flex items-center justify-center rounded-full text-[10px] font-bold uppercase"
        style={{ width: 18, height: 18, background: "var(--accent-soft)", color: "var(--accent)" }}
      >
        {(host || "?").charAt(0)}
      </span>
      <span className="truncate max-w-[220px]">{host}</span>
    </span>
  );
}

function WebCard({ item }: { item: WebResult }) {
  return (
    <article className="card p-4 sm:p-5 animate-fade-up">
      <Domain url={item.url} source={item.source} />
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group mt-1.5 flex items-start gap-1.5 text-lg sm:text-xl font-bold leading-snug hover:underline"
      >
        <span>{item.title}</span>
        <ArrowUpRight size={16} className="mt-1 shrink-0 opacity-0 group-hover:opacity-70 transition-opacity" />
      </a>
      {item.snippet && (
        <p className="mt-2 text-sm sm:text-[15px] leading-relaxed" style={{ color: "var(--muted)" }}>
          {item.snippet}
        </p>
      )}
    </article>
  );
}

function ImageCard({ item }: { item: ImageResult }) {
  return (
    <a
      href={item.sourceUrl || item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="card overflow-hidden block animate-fade-up group"
    >
      <div className="relative h-40 sm:h-48 overflow-hidden" style={{ background: "var(--surface-2)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.thumbnail}
          alt={item.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.opacity = "0";
          }}
        />
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold line-clamp-2">{item.title}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <Domain url={item.url} source={item.source} />
          {item.license && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
              {item.license}
            </span>
          )}
        </div>
      </div>
    </a>
  );
}

function NewsCard({ item }: { item: NewsResult }) {
  return (
    <article className="card p-4 sm:p-5 flex gap-4 animate-fade-up">
      {item.thumbnail && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.thumbnail}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="hidden sm:block w-28 h-24 rounded-xl object-cover shrink-0"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <Domain url={item.url} source={item.source} />
          {item.date && (
            <span className="inline-flex items-center gap-1 text-xs" style={{ color: "var(--muted)" }}>
              <Clock size={12} /> {new Date(item.date).toLocaleDateString()}
            </span>
          )}
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 block text-base sm:text-lg font-bold leading-snug hover:underline"
        >
          {item.title}
        </a>
        {item.snippet && (
          <p className="mt-1.5 text-sm line-clamp-2" style={{ color: "var(--muted)" }}>
            {item.snippet}
          </p>
        )}
      </div>
    </article>
  );
}

function VideoCard({ item }: { item: VideoResult }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="card overflow-hidden block animate-fade-up group"
    >
      <div className="relative h-40 sm:h-44" style={{ background: "var(--surface-2)" }}>
        {item.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnail}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = "0";
            }}
          />
        ) : null}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-full p-3 bg-black/55 text-white">
            <PlayCircle size={26} />
          </span>
        </span>
        {item.duration && (
          <span className="absolute bottom-2 end-2 rounded bg-black/70 text-white text-[11px] px-1.5 py-0.5">
            {item.duration}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold line-clamp-2">{item.title}</p>
        <div className="mt-1.5">
          <Domain url={item.url} source={item.source} />
        </div>
      </div>
    </a>
  );
}

export function Results({
  data,
  instantAnswer,
  loading,
  error,
  onSelectCategory,
  onPageChange,
}: {
  data: SearchResponse | null;
  instantAnswer?: InstantAnswer | null;
  loading: boolean;
  error: string | null;
  onSelectCategory: (c: SearchCategory) => void;
  onPageChange: (p: number) => void;
}) {
  const { t, locale } = useApp();
  const category = data?.category ?? "web";
  const page = data?.page ?? 1;

  if (loading) {
    return (
      <div className="mt-8 space-y-3" aria-live="polite">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="card p-5 space-y-3">
            <div className="skeleton h-3 w-32" />
            <div className="skeleton h-5 w-3/4" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-5/6" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="card mt-8 p-8 text-center animate-fade-up">
        <AlertTriangle size={32} className="mx-auto" style={{ color: "var(--accent)" }} />
        <h2 className="mt-3 text-lg font-bold">{t.errorTitle}</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{error}</p>
        <button
          type="button"
          onClick={() => onPageChange(page)}
          className="mt-4 rounded-full px-5 py-2 text-sm font-bold text-white"
          style={{ background: "linear-gradient(90deg,#1ed760,#00c4b4)" }}
        >
          {t.retry}
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <section className="mt-6 sm:mt-8">
      {/* Tabs */}
      <div className="flex items-center gap-1 sm:gap-2 border-b overflow-x-auto" style={{ borderColor: "var(--border)" }}>
        {TABS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelectCategory(key)}
            className={`px-3 sm:px-4 py-3 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition-colors ${
              category === key ? "tab-active" : "border-transparent hover:opacity-80"
            }`}
            style={category === key ? undefined : { color: "var(--muted)" }}
          >
            <Icon size={16} />
            {t[key]}
          </button>
        ))}
        <span className="ms-auto hidden sm:inline text-xs pb-2" style={{ color: "var(--muted)" }}>
          {t.resultsCount.replace("{count}", String(data.results.length))}
        </span>
      </div>

      {instantAnswer && category === "web" && page === 1 && (
        <div className="card mt-5 p-5 animate-fade-up" style={{ background: "var(--accent-soft)" }}>
          <p className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--accent)" }}>
            {t.instantAnswers} · {instantAnswer.source}
          </p>
          <h3 className="mt-1 text-lg font-bold">{instantAnswer.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            {instantAnswer.text}
          </p>
          <a
            href={instantAnswer.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold hover:underline"
            style={{ color: "var(--accent)" }}
          >
            {instantAnswer.source} <ExternalLink size={13} />
          </a>
        </div>
      )}

      {data.notice && (
        <p className="mt-4 text-xs flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
          <AlertTriangle size={13} /> {t.providerNote}
        </p>
      )}

      {data.results.length === 0 ? (
        <div className="card mt-6 p-10 text-center animate-fade-up">
          <SearchX size={34} className="mx-auto" style={{ color: "var(--accent)" }} />
          <h2 className="mt-3 text-lg font-bold">{t.noResults}</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>{t.noResultsHint}</p>
        </div>
      ) : category === "images" ? (
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {data.results.map((r, i) =>
            r.type === "image" ? <ImageCard key={`${r.url}-${i}`} item={r} /> : null
          )}
        </div>
      ) : category === "videos" ? (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.results.map((r, i) =>
            r.type === "video" ? <VideoCard key={`${r.url}-${i}`} item={r} /> : null
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {data.results.map((r, i) => {
            if (category === "news" && r.type === "news") return <NewsCard key={`${r.url}-${i}`} item={r} />;
            if (r.type === "web") return <WebCard key={`${r.url}-${i}`} item={r} />;
            return null;
          })}
        </div>
      )}

      {/* Pagination */}
      {data.results.length > 0 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="pill px-4 py-2 text-sm font-semibold disabled:opacity-40"
          >
            {t.previous}
          </button>
          <span className="text-sm font-medium" style={{ color: "var(--muted)" }}>
            {t.page.replace("{page}", String(page))}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            className="pill px-4 py-2 text-sm font-semibold"
          >
            {t.next}
          </button>
        </div>
      )}

      <p className="mt-8 text-center text-[11px]" style={{ color: "var(--muted)" }}>
        {data.provider} · {t.poweredBy} · {locale === "ar" ? "Brave Search API attribution" : ""}
      </p>
    </section>
  );
}
