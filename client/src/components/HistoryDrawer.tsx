import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Clock, Trash2, X, ShieldCheck } from "lucide-react";
import { useApp } from "./Providers";
import { prefersReducedMotion } from "@/lib/useGsap";

export function HistoryDrawer({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (q: string) => void;
}) {
  const { history, clearHistory, t, user } = useApp();
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const direction = typeof document !== "undefined" && document.documentElement.dir === "rtl" ? -100 : 100;

  useEffect(() => {
    if (!open || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      gsap.fromTo(panelRef.current, { xPercent: direction }, { xPercent: 0, duration: 0.3, ease: "power2.out" });
    });
    return () => ctx.revert();
  }, [open, direction]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const requestClose = () => {
    if (prefersReducedMotion() || !panelRef.current) {
      onClose();
      return;
    }
    gsap.to(panelRef.current, {
      xPercent: direction,
      duration: 0.2,
      ease: "power2.in",
      onComplete: onClose,
    });
    gsap.to(backdropRef.current, { opacity: 0, duration: 0.2 });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.searchHistory}>
      <div ref={backdropRef} className="absolute inset-0" style={{ background: "var(--overlay)" }} onClick={requestClose} />
      <aside
        ref={panelRef}
        className="relative z-10 flex h-full w-full max-w-sm flex-col p-5"
        style={{ background: "var(--surface)", borderInlineStart: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-lg font-medium">
            <Clock size={18} style={{ color: "var(--accent-strong)" }} />
            {t.searchHistory}
          </h2>
          <button type="button" onClick={requestClose} className="btn-ghost" aria-label={t.close}>
            <X size={16} />
          </button>
        </div>

        <p className="mono mt-2" style={{ color: "var(--muted)" }}>
          {user ? t.savedHistory : t.authRequired}
        </p>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => void clearHistory()}
            className="mt-4 inline-flex items-center gap-1.5 self-start text-[13px] font-medium hover:underline"
            style={{ color: "var(--accent-strong)" }}
          >
            <Trash2 size={13} /> {t.clearHistory}
          </button>
        )}

        <div className="mt-4 flex-1 space-y-2 overflow-y-auto">
          {history.length === 0 ? (
            <p className="py-8 text-center text-sm" style={{ color: "var(--muted)" }}>
              {t.noHistory}
            </p>
          ) : (
            history.map((q, i) => (
              <button
                key={`${q}-${i}`}
                type="button"
                onClick={() => {
                  onSelect(q);
                  onClose();
                }}
                className="pill flex w-full items-center gap-2 px-4 py-2.5 text-start text-[15px]"
              >
                <Clock size={14} style={{ color: "var(--muted)" }} className="shrink-0" />
                <span className="truncate">{q}</span>
              </button>
            ))
          )}
        </div>

        <p className="mono flex items-center gap-1.5 pt-3" style={{ color: "var(--muted)" }}>
          <ShieldCheck size={14} style={{ color: "var(--accent-strong)" }} />
          {t.privacyPill}
        </p>
      </aside>
    </div>
  );
}
