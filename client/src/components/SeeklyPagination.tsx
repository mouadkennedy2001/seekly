import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useApp } from "./Providers";
import { prefersReducedMotion } from "@/lib/useGsap";

const MAX_BRAND_PAGES = 10;

export function SeeklyPagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  const { locale, t } = useApp();
  const visualRef = useRef<HTMLDivElement>(null);
  const brandPage = Math.min(Math.max(1, page), MAX_BRAND_PAGES);
  const brandSrc = `/brand/pagination/${brandPage}${locale}.png`;

  useEffect(() => {
    if (!visualRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".pagination-visual",
        { opacity: 0.35, y: 8 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
      );
    }, visualRef);
    return () => ctx.revert();
  }, [brandPage, locale]);

  const pageCount = Math.min(Math.max(totalPages, 1), MAX_BRAND_PAGES);
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex flex-col items-center gap-4"
      ref={visualRef}
    >
      {/* Official Seekly pagination artwork from DESIGN logos (1..10, AR/EN) */}
      <div className="card-product w-full max-w-3xl px-3 py-4 sm:px-6">
        <div className="relative flex items-center justify-center">
          <img
            key={brandSrc}
            src={brandSrc}
            alt={t.page.replace("{page}", String(page))}
            className="pagination-visual h-auto max-h-32 w-full max-w-[680px] object-contain"
            loading="lazy"
            decoding="async"
          />
          {page > MAX_BRAND_PAGES && (
            <span className="mono absolute bottom-0 end-2 rounded-btn px-2 py-1" style={{ background: "var(--accent)", color: "var(--accent-ink)" }}>
              {t.page.replace("{page}", String(page))}
            </span>
          )}
        </div>
      </div>

      {/* Accessible interactive controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="btn-outline px-4 py-2 text-[13px] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t.previous}
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            onClick={() => onChange(p)}
            className={`mono min-w-[36px] rounded-btn border px-2.5 py-2 ${
              p === page ? "btn-primary" : "pill"
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          className="btn-outline px-4 py-2 text-[13px]"
        >
          {t.next}
        </button>
      </div>
    </nav>
  );
}
