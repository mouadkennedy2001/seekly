import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "forest-ink": "var(--color-forest-ink)",
        "parchment-cream": "var(--color-parchment-cream)",
        "card-linen": "var(--color-card-linen)",
        "sage-charcoal": "var(--color-sage-charcoal)",
        "muted-moss": "var(--color-muted-moss)",
        "vivid-green": "var(--color-vivid-green)",
        "deep-botanical": "var(--color-deep-botanical)",
        "brand-green": "#12D353",
        "brand-cyan": "#00C8FF",
        "brand-navy": "#0E1A22",
        "brand-circle": "#E0F9FF",
      },
      fontFamily: {
        sans: ["var(--font-abc-favorit)"],
        mono: ["var(--font-geist-mono)"],
      },
      maxWidth: {
        page: "1200px",
      },
      borderRadius: {
        btn: "6px",
        card: "9px",
      },
    },
  },
  plugins: [],
};
export default config;
