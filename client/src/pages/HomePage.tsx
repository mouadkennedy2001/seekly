import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Lock, HardDrive, ShieldCheck, ArrowRight } from "lucide-react";
import { useApp } from "@/components/Providers";
import { Logo } from "@/components/Logo";
import { SearchBox } from "@/components/SearchBox";
import { useGsap, prefersReducedMotion } from "@/lib/useGsap";
import type { SearchCategory } from "@/lib/types";

export function HomePage({ onSearch }: { onSearch: (q: string, category?: SearchCategory) => void }) {
  const { locale, t } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);

  useGsap(rootRef, () => {
    gsap.from(".hero-step", {
      opacity: 0,
      y: 16,
      duration: 0.5,
      stagger: 0.08,
      ease: "power2.out",
    });
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          gsap.fromTo(
            entry.target,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.55, ease: "power2.out", clearProps: "transform" }
          );
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1 }
    );
    root.querySelectorAll(".reveal-band").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const privacyCards = [
    { icon: Lock, title: t.privacyCard1Title, body: t.privacyCard1Body },
    { icon: HardDrive, title: t.privacyCard2Title, body: t.privacyCard2Body },
    { icon: ShieldCheck, title: t.privacyCard3Title, body: t.privacyCard3Body },
  ];

  return (
    <div ref={rootRef}>
      {/* Hero */}
      <section className="mx-auto flex max-w-3xl flex-col items-center px-4 pb-20 pt-16 text-center sm:px-6 sm:pt-24">
        <div className="hero-step announcement-pill mono mb-6">
          <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} />
          {t.tagline}
        </div>

        <h1 className="hero-step mb-4" aria-label="Seekly">
          <Logo size="lg" />
        </h1>

        <p className="hero-step mb-10 max-w-[700px] text-[18px] leading-[1.17] tracking-[-0.18px]" style={{ color: "var(--muted)" }}>
          {t.homeSubtitle}
        </p>

        <div className="hero-step w-full">
          <SearchBox initialQuery="" onSubmit={(v) => onSearch(v)} autoFocus />
        </div>

        <div className="hero-step mono mt-6 flex flex-wrap items-center justify-center gap-2" style={{ color: "var(--muted)" }}>
          {(["web", "images", "news", "videos"] as SearchCategory[]).map((c) => (
            <span key={c} className="pill px-3.5 py-1.5">
              {t[c]}
            </span>
          ))}
        </div>
        <p className="mono hero-step mt-4" style={{ color: "var(--muted)" }}>
          {t.homeCategoryHint}
        </p>
      </section>

      {/* Brand pagination showcase — official DESIGN logos artwork */}
      <section className="reveal-band mx-auto max-w-page px-4 pb-20 sm:px-6">
        <div className="card-product p-6 sm:p-10">
          <div className="mx-auto mb-6 max-w-[700px] text-center">
            <p className="mono mb-2" style={{ color: "var(--muted)" }}>
              SEEKLY · {locale.toUpperCase()}
            </p>
            <h2 className="section-title">{t.brandPaginationTitle}</h2>
            <p className="mt-3 text-[18px] leading-[1.17]" style={{ color: "var(--muted)" }}>
              {t.brandPaginationBody}
            </p>
          </div>
          <img
            src={`/brand/pagination/1${locale}.png`}
            alt="Seekly pagination design"
            className="mx-auto h-auto max-h-40 w-full max-w-[760px] object-contain"
            loading="lazy"
          />
        </div>
      </section>

      {/* Privacy section — emoji-punctuated centered heading per DESIGN.md */}
      <section className="reveal-band mx-auto max-w-page px-4 pb-20 sm:px-6">
        <div className="mx-auto mb-10 max-w-[700px] text-center">
          <h2 className="section-title">{t.privacyHeading}</h2>
          <p className="mt-4 text-[18px] leading-[1.17]" style={{ color: "var(--muted)" }}>
            {t.privacySubtitle}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {privacyCards.map(({ icon: Icon, title, body }) => (
            <div key={title} className="card p-6">
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-btn"
                style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
              >
                <Icon size={18} />
              </span>
              <h3 className="mt-4 text-[18px] font-medium leading-[1.17]">{title}</h3>
              <p className="mt-2 text-[15px] leading-[1.33]" style={{ color: "var(--muted)" }}>
                {body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Dark feature block — Sage Charcoal inverse band */}
      <section className="reveal-band w-full" style={{ background: "var(--color-sage-charcoal)" }}>
        <div className="mx-auto grid max-w-page items-center gap-10 px-4 py-20 sm:px-6 md:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="section-title" style={{ color: "var(--color-parchment-cream)" }}>
              {t.darkFeatureTitle}
            </h2>
            <p className="mt-5 max-w-[600px] text-[18px] leading-[1.33]" style={{ color: "rgba(243, 251, 233, 0.82)" }}>
              {t.darkFeatureBody}
            </p>
            <ul className="mt-8 space-y-3">
              {[t.darkFeaturePoint1, t.darkFeaturePoint2, t.darkFeaturePoint3].map((point) => (
                <li
                  key={point}
                  className="mono flex items-center gap-3 rounded-btn px-4 py-3"
                  style={{ background: "rgba(243, 251, 233, 0.08)", color: "var(--color-parchment-cream)" }}
                >
                  <ArrowRight size={14} style={{ color: "var(--color-vivid-green)" }} className="shrink-0" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="mx-auto w-full max-w-xs overflow-hidden rounded-card" style={{ background: "var(--color-card-linen)" }}>
            <img
              src="/brand/mainlogo.png"
              alt="Seekly brand mark"
              className="h-auto w-full object-contain"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
