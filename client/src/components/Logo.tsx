/** Seekly wordmark derived from the DESIGN logos identity:
 *  green "S", cyan active "e", deep-navy "kly" and a green chevron. */
export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const width = size === "lg" ? 250 : size === "sm" ? 132 : 184;
  const height = size === "lg" ? 64 : size === "sm" ? 34 : 46;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 260 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Seekly"
      className="block"
    >
      <text x="8" y="55" fontFamily="Inter, sans-serif" fontSize="64" fontWeight="700" fill="var(--brand-green)">
        S
      </text>
      <text x="52" y="55" fontFamily="Inter, sans-serif" fontSize="64" fontWeight="700" fill="var(--brand-cyan)">
        e
      </text>
      <text x="95" y="55" fontFamily="Inter, sans-serif" fontSize="64" fontWeight="700" fill="var(--brand-ink)">
        kly
      </text>
      <path
        d="M224 23 L236 35 L224 47"
        stroke="var(--brand-green)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
