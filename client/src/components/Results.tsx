import { useEffect, useRef } from "react";
import gsap from "gsap";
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
import { SeeklyPagination } from "./SeeklyPagination";
import { prefersReducedMotion } from "@/lib/useGsap";
import type {
  ImageResult,
  InstantAnswer,
  NewsResult,
  SearchCategory,
  SearchResponse,
  VideoResult,
  WebResult,
} from "@/lib/types";

export const TABS: Array<{ key: SearchCategory; icon: LucideIcon }> = [
  { key: "web", icon: Globe },
  { key: "images", icon: ImageIcon },
  { key: "news", icon: Newspaper },
  { key: "videos", icon: PlayCircle },
];

/** Defense-in-depth: only allow public http(s) links, even if an upstream feed was tampered with. */
function safeHref(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    if (url.username || url.password) return undefined;
    const host = url.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function Domain({ url, source }: { url: string; source?: string }) {
  let host = source;
  try {
    host = host || new URL(url).hostname.replace(/^www\./, "");
  } catch {
    host = host || url;
  }
  return (
    <span className="mono inline-flex max-w-full items-center gap-1.5" style={{ color: "var(--muted)" }}>
      <span
        className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-[10px] font-bold uppercase"
        style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
      >
        {(host || "?").charAt(0)}
      </span>
      <span className="truncate max-w-[220px]">{host}</span>
    </span>
  );
}

function WebCard({ item }: { item: WebResult }) {
  const href = safeHref(item.url);
  return (
    <article className="card result-card p-4 sm:p-6">
      <Domain url={item.url} source={item.source} />
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="no-referrer"
        className="group mt-1.5 flex items-start gap-1.5 text-lg font-medium leading-snug hover:underline sm:text-xl"
      >
        <span>{item.title}</span>
        <ArrowUpRight size={16} className="mt-1 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
      </a>
      {item.snippet && (
        <p className="mt-2 text-[15px] leading-[1.33]" style={{ color: "var(--muted)" }}>
          {item.snippet}
        </p>
      )}
    </article>
  );
}

function ImageCard({ item }: { item: ImageResult }) {
  const href = safeHref(item.sourceUrl || item.url);
  const thumb = safeHref(item.thumbnail) || safeHref(item.url);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      className="card result-card group block overflow-hidden p-0"
    >
      <div className="relative h-40 overflow-hidden sm:h-48" style={{ background: "var(--surface-2)" }}>
        {thumb && (
          <img
            src={thumb}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = "0";
            }}
          />
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <Domain url={item.url} source={item.source} />
          {item.license && (
            <span
              className="mono rounded-btn px-1.5 py-0.5 text-[10px] font-bold"
              style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
            >
              {item.license}
            </span>
          )}
        </div>
      </div>
    </a>
  );
}

function NewsCard({ item }: { item: NewsResult }) {
  const href = safeHref(item.url);
  const thumb = safeHref(item.thumbnail);
  let dateLabel = "";
  if (item.date) {
    const d = new Date(item.date);
    if (!Number.isNaN(d.getTime())) dateLabel = d.toLocaleDateString();
  }
  return (
    <article className="card result-card flex gap-4 p-4 sm:p-5">
      {thumb && (
        <img
          src={thumb}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="hidden h-24 w-28 shrink-0 rounded-card object-cover sm:block"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Domain url={item.url} source={item.source} />
          {dateLabel && (
            <span className="mono inline-flex items-center gap-1" style={{ color: "var(--muted)" }}>
              <Clock size={12} /> {dateLabel}
            </span>
          )}
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
          className="mt-1.5 block text-base font-medium leading-snug hover:underline sm:text-lg"
        >
          {item.title}
        </a>
        {item.snippet && (
          <p className="mt-1.5 line-clamp-2 text-sm" style={{ color: "var(--muted)" }}>
            {item.snippet}
          </p>
        )}
      </div>
    </article>
  );
}

function VideoCard({ item }: { item: VideoResult }) {
  const href = safeHref(item.url);
  const thumb = safeHref(item.thumbnail);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      className="card result-card group block overflow-hidden p-0"
    >
      <div className="relative h-40 overflow-hidden sm:h-44" style={{ background: "var(--surface-2)" }}>
        {thumb && (
          <img
            src={thumb}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = "0";
            }}
          />
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-black/55 p-3 text-white">
            <PlayCircle size={26} />
          </span>
        </span>
        {item.duration && (
          <span className="absolute bottom-2 end-2 rounded-btn bg-black/70 px-1.5 py-0.5 text-[11px] text-white">
            {item.duration}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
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
  const { t } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const category = data?.category ?? "web";
  const page = data?.page ?? 1;

  useEffect(() => {
    if (loading || !data || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".result-card", {
        opacity: 0,
        y: 12,
        duration: 0.38,
        stagger: 0.045,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    }, containerRef);
    return () => ctx.revert();
  }, [loading, data, category]);

  if (loading) {
    return (
      <div className="mt-8 space-y-3" aria-live="polite">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="card space-y-3 p-5">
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
      <div className="card mt-8 p-8 text-center">
        <AlertTriangle size={32} className="mx-auto" style={{ color: "var(--accent-strong)" }} />
        <h2 className="mt-3 text-lg font-medium">{t.errorTitle}</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {error}
        </p>
        <button type="button" onClick={() => onPageChange(page)} className="btn-primary mt-4">
          {t.retry}
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <section ref={containerRef} className="mt-6 sm:mt-8">
      <div
        className="flex items-center gap-1 overflow-x-auto border-b sm:gap-2"
        style={{ borderColor: "var(--border)" }}
        role="tablist"
      >
        {TABS.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={category === key}
            onClick={() => onSelectCategory(key)}
            className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-[15px] font-medium transition-colors sm:px-4 ${
              category === key ? "tab-active" : "border-transparent hover:opacity-80"
            }`}
            style={category === key ? undefined : { color: "var(--muted)" }}
          >
            <Icon size={16} />
            {t[key]}
          </button>
        ))}
        <span className="mono ms-auto hidden pb-2 sm:inline" style={{ color: "var(--muted)" }}>
          {t.resultsCount.replace("{count}", String(data.results.length))}
        </span>
      </div>

      {instantAnswer && category === "web" && page === 1 && (
        <div className="card result-card mt-5 p-5" style={{ background: "var(--surface-2)" }}>
          <p className="mono text-[12px] font-bold uppercase" style={{ color: "var(--accent-strong)" }}>
            {t.instantAnswers} · {instantAnswer.source}
          </p>
          <h3 className="mt-1 text-lg font-medium">{instantAnswer.title}</h3>
          <p className="mt-1.5 text-[15px] leading-[1.33]" style={{ color: "var(--muted)" }}>
            {instantAnswer.text}
          </p>
          <a
            href={safeHref(instantAnswer.url)}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium hover:underline"
            style={{ color: "var(--accent-strong)" }}
          >
            {instantAnswer.source} <ExternalLink size={13} />
          </a>
        </div>
      )}

      {data.notice && (
        <p className="mono mt-4 flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
          <AlertTriangle size={13} /> {t.providerNote}
        </p>
      )}

      {data.results.length === 0 ? (
        <div className="card mt-6 p-10 text-center">
          <SearchX size={34} className="mx-auto" style={{ color: "var(--accent-strong)" }} />
          <h2 className="mt-3 text-lg font-medium">{t.noResults}</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {t.noResultsHint}
          </p>
        </div>
      ) : category === "images" ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {data.results.map((r, i) => (r.type === "image" ? <ImageCard key={`${r.url}-${i}`} item={r} /> : null))}
        </div>
      ) : category === "videos" ? (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.results.map((r, i) => (r.type === "video" ? <VideoCard key={`${r.url}-${i}`} item={r} /> : null))}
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

      {data.results.length > 0 && (
        <SeeklyPagination page={page} totalPages={20} onChange={onPageChange} />
      )}

      <p className="mono mt-8 text-center" style={{ color: "var(--muted)" }}>
        {data.provider} · {t.poweredBy}
        {data.provider.includes("Brave") ? ` · ${t.poweredByBrave}` : ""}
      </p>
    </section>
  );
}
