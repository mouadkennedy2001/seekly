import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useApp } from "./Providers";

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="border-t py-6" style={{ borderColor: "var(--border)" }}>
      <div className="mx-auto flex max-w-page flex-col items-center justify-between gap-4 px-4 text-[13px] sm:flex-row sm:px-6">
        <p className="mono flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
          <ShieldCheck size={14} style={{ color: "var(--accent-strong)" }} />
          {t.attribution}
        </p>
        <nav aria-label="Footer navigation" className="mono flex flex-wrap items-center gap-4" style={{ color: "var(--muted)" }}>
          <Link to="/about" className="hover:underline">{t.about}</Link>
          <Link to="/privacy" className="hover:underline">{t.privacy}</Link>
          <Link to="/security" className="hover:underline">{t.security}</Link>
          <span dir="ltr">Seekly © 2026</span>
        </nav>
      </div>
    </footer>
  );
}
