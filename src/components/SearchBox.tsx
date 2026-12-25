"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, X, Clock, Sparkles } from "lucide-react";
import { useApp } from "./Providers";

export function SearchBox({
  initialQuery,
  onSubmit,
  autoFocus,
}: {
  initialQuery: string;
  onSubmit: (q: string) => void;
  autoFocus?: boolean;
}) {
  const { locale, t, history } = useApp();
  const [value, setValue] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setValue(initialQuery), [initialQuery]);
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (!q) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/suggest?q=${encodeURIComponent(q)}&lang=${locale}&history=${encodeURIComponent(history.slice(0, 12).join("|"))}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: string[] };
        setSuggestions(data.suggestions ?? []);
        setActive(-1);
      } catch {
        // aborted or offline
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, locale, history]);

  const submit = (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setOpen(false);
    setActive(-1);
    onSubmit(clean);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((prev) => Math.max(prev - 1, -1));
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      submit(active >= 0 && suggestions[active] ? suggestions[active] : value);
    }
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
        className="search-shell flex items-center gap-2 sm:gap-3 px-4 sm:px-5 py-2.5 sm:py-3"
      >
        <Search size={20} style={{ color: "var(--muted)" }} className="shrink-0" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t.searchPlaceholder}
          aria-label={t.search}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 min-w-0 bg-transparent outline-none text-base sm:text-lg placeholder:opacity-60"
          style={{ color: "var(--text)" }}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="p-1.5 rounded-full hover:opacity-70"
            aria-label={t.clear}
          >
            <X size={17} style={{ color: "var(--muted)" }} />
          </button>
        )}
        <button
          type="submit"
          className="rounded-full px-4 sm:px-6 py-2 font-bold text-sm sm:text-base text-white shrink-0 transition-transform active:scale-95"
          style={{ background: "linear-gradient(90deg,#1ed760,#00c4b4)" }}
        >
          {t.search}
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul
          className="absolute z-40 mt-2 w-full overflow-hidden border shadow-xl"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            borderRadius: 18,
          }}
          role="listbox"
        >
          {suggestions.map((s, i) => (
            <li key={`${s}-${i}`}>
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => submit(s)}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-start text-sm sm:text-base"
                style={{
                  background: i === active ? "var(--accent-soft)" : "transparent",
                }}
              >
                {history.some((h) => h.toLowerCase() === s.toLowerCase()) ? (
                  <Clock size={15} style={{ color: "var(--muted)" }} />
                ) : (
                  <Sparkles size={15} style={{ color: "var(--accent)" }} />
                )}
                <span className="truncate">{s}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
