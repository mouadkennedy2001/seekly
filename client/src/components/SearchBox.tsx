import React, { useEffect, useRef, useState } from "react";
import { Search, X, Clock, Sparkles } from "lucide-react";
import { useApp } from "./Providers";
import { fetchSuggestions } from "@/lib/api";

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
  const [remote, setRemote] = useState<string[]>([]);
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
      setRemote([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const data = await fetchSuggestions({ query: q, lang: locale, signal: controller.signal });
        setRemote(data.suggestions);
        setActive(-1);
      } catch {
        // aborted or offline
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, locale]);

  // Local history is merged on-device so private queries never leave the browser.
  const localMatches = history
    .filter((h) => h.toLowerCase().includes(value.trim().toLowerCase()) && h.toLowerCase() !== value.trim().toLowerCase())
    .slice(0, 4);
  const suggestions = Array.from(new Set([...localMatches, ...remote]))
    .filter((s) => s.toLowerCase() !== value.trim().toLowerCase())
    .slice(0, 8);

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
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
        className="search-shell flex items-center gap-2 px-4 py-3 sm:gap-3 sm:px-5"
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
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-lg"
          style={{ color: "var(--text)" }}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="rounded-btn p-1.5 hover:opacity-70"
            aria-label={t.clear}
          >
            <X size={17} style={{ color: "var(--muted)" }} />
          </button>
        )}
        <button type="submit" className="btn-primary shrink-0 px-4 py-2 sm:px-6">
          {t.search}
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul
          className="absolute z-40 mt-2 w-full overflow-hidden border"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
            borderRadius: "var(--radius-lg)",
            boxShadow: "var(--shadow-product)",
          }}
          role="listbox"
        >
          {suggestions.map((s, i) => {
            const fromHistory = localMatches.some((h) => h.toLowerCase() === s.toLowerCase());
            return (
              <li key={`${s}-${i}`}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => submit(s)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-start text-[15px]"
                  style={{ background: i === active ? "var(--accent-soft)" : "transparent" }}
                >
                  {fromHistory ? (
                    <Clock size={15} style={{ color: "var(--muted)" }} />
                  ) : (
                    <Sparkles size={15} style={{ color: "var(--accent-strong)" }} />
                  )}
                  <span className="truncate">{s}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
