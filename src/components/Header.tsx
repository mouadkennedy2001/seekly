"use client";

import React from "react";
import Link from "next/link";
import { History, Moon, Sun, Monitor, Globe, LogIn, LogOut, User as UserIcon } from "lucide-react";
import { Logo } from "./Logo";
import { useApp } from "./Providers";

export function Header({
  compact,
  onOpenHistory,
}: {
  compact: boolean;
  onOpenHistory: () => void;
}) {
  const { locale, setLocale, theme, setTheme, resolvedTheme, t, user, setAuthModalOpen, signOut } = useApp();

  const cycleTheme = () => {
    setTheme(theme === "system" ? "light" : theme === "light" ? "dark" : "system");
  };

  const ThemeIcon = theme === "system" ? Monitor : resolvedTheme === "dark" ? Sun : Moon;

  return (
    <header
      className={`w-full transition-all duration-300 ${
        compact ? "border-b" : ""
      }`}
      style={compact ? { borderColor: "var(--border)", background: "var(--surface)" } : undefined}
    >
      <div
        className={`mx-auto flex items-center justify-between px-4 sm:px-6 ${
          compact ? "h-16 max-w-6xl" : "h-20 max-w-4xl"
        }`}
      >
        <Link href="/" aria-label="Seekly home" className="flex items-center gap-2 shrink-0">
          <Logo size={compact ? "sm" : "md"} />
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            className="pill px-2.5 py-2 sm:px-3 inline-flex items-center gap-1.5 text-sm font-medium"
            onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
            title={t.language}
            aria-label={t.language}
          >
            <Globe size={16} />
            <span>{locale === "ar" ? "EN" : "AR"}</span>
          </button>

          <button
            type="button"
            className="pill p-2 sm:px-3 inline-flex items-center gap-1.5 text-sm font-medium"
            onClick={cycleTheme}
            title={theme === "system" ? "System" : theme === "dark" ? t.themeLight : t.themeDark}
            aria-label="Toggle theme"
          >
            <ThemeIcon size={16} />
          </button>

          <button
            type="button"
            className="pill p-2 sm:px-3 inline-flex items-center gap-1.5 text-sm font-medium"
            onClick={onOpenHistory}
            title={t.searchHistory}
            aria-label={t.searchHistory}
          >
            <History size={16} />
          </button>

          {user ? (
            <button
              type="button"
              className="pill p-2 sm:px-3 inline-flex items-center gap-1.5 text-sm font-medium"
              onClick={() => void signOut()}
              title={`${t.signOut} (${user.email})`}
              aria-label={t.signOut}
            >
              <LogOut size={16} />
              <span className="hidden sm:inline max-w-[90px] truncate">
                {user.email?.split("@")[0] ?? <UserIcon size={16} />}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="rounded-full px-3 py-2 sm:px-4 text-sm font-bold text-white inline-flex items-center gap-1.5"
              style={{ background: "linear-gradient(90deg,#1ed760,#00c4b4)" }}
              onClick={() => setAuthModalOpen(true)}
            >
              <LogIn size={15} />
              <span className="hidden xs:inline sm:inline">{t.signIn}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
