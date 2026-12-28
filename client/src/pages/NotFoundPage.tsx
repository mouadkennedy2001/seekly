import { useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { SearchX } from "lucide-react";
import { useApp } from "@/components/Providers";
import { useGsap } from "@/lib/useGsap";

export function NotFoundPage() {
  const { t } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);

  useGsap(rootRef, () => {
    gsap.from(".notfound-step", { opacity: 0, y: 14, duration: 0.45, stagger: 0.07, ease: "power2.out" });
  }, []);

  return (
    <div ref={rootRef} className="mx-auto flex max-w-xl flex-col items-center px-4 pb-28 pt-24 text-center sm:px-6">
      <span
        className="notfound-step inline-flex h-16 w-16 items-center justify-center rounded-card"
        style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
      >
        <SearchX size={32} />
      </span>
      <p className="mono notfound-step mt-6 text-[13px] font-bold" style={{ color: "var(--accent-strong)" }}>
        404
      </p>
      <h1 className="notfound-step section-title mt-2">{t.notFoundTitle}</h1>
      <p className="notfound-step mt-4 text-[18px] leading-[1.33]" style={{ color: "var(--muted)" }}>
        {t.notFoundBody}
      </p>
      <Link to="/" className="btn-primary notfound-step mt-8">
        {t.backHome}
      </Link>
    </div>
  );
}
