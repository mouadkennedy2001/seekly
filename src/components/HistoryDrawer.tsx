"use client";

import React from "react";
import { Clock, Trash2, X } from "lucide-react";
import { useApp } from "./Providers";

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
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.searchHistory}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside
        className="relative z-10 h-full w-full max-w-sm p-5 flex flex-col shadow-2xl"
        style={{ background: "var(--surface)", borderInlineStart: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold inline-flex items-center gap-2">
            <Clock size={18} style={{ color: "var(--accent)" }} />
            {t.searchHistory}
          </h2>
          <button type="button" onClick={onClose} className="pill p-2" aria-label={t.close}>
            <X size={16} />
          </button>
        </div>

        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
          {user ? t.savedHistory : t.authRequired}
        </p>

        {history.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="mt-4 self-start inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-70"
            style={{ color: "var(--accent)" }}
          >
            <Trash2 size={13} /> {t.clearHistory}
          </button>
        )}

        <div className="mt-4 flex-1 overflow-y-auto space-y-2">
          {history.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: "var(--muted)" }}>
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
                className="w-full pill px-4 py-2.5 text-start text-sm flex items-center gap-2 hover:border-(--accent)"
              >
                <Clock size={14} style={{ color: "var(--muted)" }} className="shrink-0" />
                <span className="truncate">{q}</span>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
