import { useRef } from "react";
import gsap from "gsap";
import { Link, NavLink } from "react-router-dom";
import { History, Moon, Sun, Monitor, Globe, LogIn, LogOut, ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";
import { useApp } from "./Providers";
import { useGsap } from "@/lib/useGsap";

export function Header({
  compact,
  onOpenHistory,
}: {
  compact: boolean;
  onOpenHistory: () => void;
}) {
  const { locale, setLocale, theme, setTheme, resolvedTheme, t, user, setAuthModalOpen, signOut } = useApp();
  const ref = useRef<HTMLElement>(null);

  useGsap(ref, () => {
    gsap.from(".header-item", {
      opacity: 0,
      y: -8,
      duration: 0.4,
      stagger: 0.04,
      ease: "power2.out",
    });
  }, []);

  const cycleTheme = () => {
    setTheme(theme === "system" ? "light" : theme === "light" ? "dark" : "system");
  };
  const ThemeIcon = theme === "system" ? Monitor : resolvedTheme === "dark" ? Sun : Moon;

  return (
    <header
      ref={ref}
      className="sticky top-0 z-30 w-full border-b"
      style={{ background: "var(--bg)", borderColor: "var(--border)" }}
    >
      <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="Seekly home" className="header-item flex shrink-0 items-center">
          <Logo size={compact ? "sm" : "md"} />
        </Link>

        <nav aria-label="Main navigation" className="header-item hidden items-center gap-6 md:flex">
          <NavLink to="/about" className="text-[15px] hover:underline">
            {t.about}
          </NavLink>
          <NavLink to="/privacy" className="text-[15px] hover:underline">
            {t.privacy}
          </NavLink>
          <NavLink to="/security" className="text-[15px] hover:underline">
            {t.security}
          </NavLink>
        </nav>

        <div className="header-item flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            className="pill px-2.5 py-2 mono inline-flex items-center gap-1.5"
            onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
            title={t.language}
            aria-label={t.language}
          >
            <Globe size={15} />
            <span>{locale === "ar" ? "EN" : "AR"}</span>
          </button>

          <button
            type="button"
            className="btn-ghost"
            onClick={cycleTheme}
            title={theme === "system" ? t.themeSystem : resolvedTheme === "dark" ? t.themeLight : t.themeDark}
            aria-label={t.themeSystem}
          >
            <ThemeIcon size={17} />
          </button>

          <button
            type="button"
            className="btn-ghost"
            onClick={onOpenHistory}
            title={t.searchHistory}
            aria-label={t.searchHistory}
          >
            <History size={17} />
          </button>

          {user ? (
            <button
              type="button"
              className="btn-outline px-3 py-2 text-[13px]"
              onClick={() => void signOut()}
              title={`${t.signOut} (${user.email})`}
              aria-label={t.signOut}
            >
              <LogOut size={15} />
              <span className="hidden max-w-[90px] truncate sm:inline">
                {user.email?.split("@")[0]}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary px-3 py-2 text-[13px] sm:px-4"
              onClick={() => setAuthModalOpen(true)}
            >
              {resolvedTheme === "dark" ? <ShieldCheck size={15} /> : <LogIn size={15} />}
              <span className="hidden sm:inline">{t.signIn}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
