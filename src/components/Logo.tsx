import React from "react";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const width = size === "lg" ? 228 : size === "sm" ? 120 : 160;
  const height = size === "lg" ? 66 : size === "sm" ? 34 : 46;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 240 70"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Seekly"
      className="seekly-logo"
    >
      <defs>
        <linearGradient id="seeklyGrad" x1="0" y1="0" x2="240" y2="70" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1ED760" />
          <stop offset="0.5" stopColor="#5CE65C" />
          <stop offset="1" stopColor="#00D9C0" />
        </linearGradient>
        <linearGradient id="seeklyGlass" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#1ED760" />
          <stop offset="1" stopColor="#00C4B4" />
        </linearGradient>
      </defs>
      {/* Magnifying glass mark */}
      <circle cx="28" cy="33" r="14" stroke="url(#seeklyGlass)" strokeWidth="6" />
      <path d="M38 43L50 55" stroke="#1ED760" strokeWidth="6" strokeLinecap="round" />
      {/* Wordmark */}
      <text
        x="62"
        y="50"
        fill="url(#seeklyGrad)"
        fontFamily="'Trebuchet MS', 'Segoe UI', 'Arial Rounded MT Bold', system-ui, sans-serif"
        fontSize="44"
        fontWeight="900"
        letterSpacing="-2"
      >
        seekly
      </text>
      <circle cx="221" cy="17" r="4.5" fill="#1ED760" />
    </svg>
  );
}
