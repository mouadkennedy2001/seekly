import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { Trash2, Check } from "lucide-react";
import { useApp } from "@/components/Providers";
import { useGsap } from "@/lib/useGsap";

export function InfoPage({ kind }: { kind: "privacy" | "security" | "about" }) {
  const { t, clearAllLocalData } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const [cleared, setCleared] = useState(false);

  useGsap(rootRef, () => {
    gsap.from(".info-step", { opacity: 0, y: 14, duration: 0.45, stagger: 0.06, ease: "power2.out" });
  }, [kind]);

  const config = {
    privacy: {
      title: t.privacyPageTitle,
      intro: t.privacyPageIntro,
      sections: [
        [t.privacySection1Title, t.privacySection1Body],
        [t.privacySection2Title, t.privacySection2Body],
        [t.privacySection3Title, t.privacySection3Body],
        [t.privacySection4Title, t.privacySection4Body],
      ],
    },
    security: {
      title: t.securityPageTitle,
      intro: t.securityPageIntro,
      sections: [
        [t.securitySection1Title, t.securitySection1Body],
        [t.securitySection2Title, t.securitySection2Body],
        [t.securitySection3Title, t.securitySection3Body],
        [t.securitySection4Title, t.securitySection4Body],
      ],
    },
    about: {
      title: t.aboutPageTitle,
      intro: t.aboutPageIntro,
      sections: [
        [t.aboutSection1Title, t.aboutSection1Body],
        [t.aboutSection2Title, t.aboutSection2Body],
        [t.aboutSection3Title, t.aboutSection3Body],
      ],
    },
  }[kind];

  return (
    <div ref={rootRef} className="mx-auto max-w-3xl px-4 pb-24 pt-14 sm:px-6">
      <p className="mono info-step mb-3" style={{ color: "var(--muted)" }}>
        SEEKLY / {kind.toUpperCase()}
      </p>
      <h1 className="info-step section-title">{config.title}</h1>
      <p className="info-step mt-5 text-[18px] leading-[1.33]" style={{ color: "var(--muted)" }}>
        {config.intro}
      </p>

      <div className="mt-10 space-y-4">
        {config.sections.map(([heading, body]) => (
          <section key={heading} className="card info-step p-6">
            <h2 className="text-[18px] font-medium leading-[1.17]">{heading}</h2>
            <p className="mt-2 text-[15px] leading-[1.46]" style={{ color: "var(--muted)" }}>
              {body}
            </p>
          </section>
        ))}
      </div>

      {kind === "privacy" && (
        <div
          className="info-step mt-8 flex flex-wrap items-center gap-4 rounded-card p-6"
          style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
        >
          <button
            type="button"
            className="btn-outline"
            onClick={async () => {
              await clearAllLocalData();
              setCleared(true);
              window.setTimeout(() => setCleared(false), 3000);
            }}
          >
            {cleared ? <Check size={16} /> : <Trash2 size={16} />}
            {t.clearLocalData}
          </button>
          {cleared && (
            <span className="mono" style={{ color: "var(--accent-strong)" }}>
              {t.localDataCleared}
            </span>
          )}
        </div>
      )}

      {kind === "about" && (
        <div className="info-step card-product mt-10 flex justify-center p-6">
          <img src="/brand/mainlogo.png" alt="Seekly brand mark" className="h-auto w-full max-w-[240px]" loading="lazy" />
        </div>
      )}

      <p className="mono info-step mt-10">
        <Link to="/" className="hover:underline" style={{ color: "var(--accent-strong)" }}>
          ← {t.backHome}
        </Link>
      </p>
    </div>
  );
}
