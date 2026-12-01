// Small pieces of the drawings' language, used sparingly: a marker swatch behind an
// important number or word, and the terracotta sparkle.

const SWATCH = { butter: "var(--color-butter)", sage: "var(--color-sage)" } as const;

/**
 * Brush strokes behind text, like the marker swatches in the artwork. Put it inside a
 * `relative isolate` wrapper: <span className="relative isolate"><Swatch />₱445</span>
 */
export function Swatch({
  tone = "butter",
  className = "",
}: {
  tone?: keyof typeof SWATCH;
  className?: string;
}) {
  const fill = SWATCH[tone];
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 60"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute top-[55%] left-1/2 -z-10 h-[80%] w-[calc(100%+0.8rem)] -translate-x-1/2 -translate-y-1/2 dark:opacity-25 ${className}`}
    >
      <rect
        x="7"
        y="4"
        width="186"
        height="22"
        rx="10"
        fill={fill}
        transform="rotate(-1.2 100 15)"
      />
      <rect x="5" y="20" width="190" height="24" rx="11" fill={fill} opacity="0.85" />
      <rect
        x="15"
        y="38"
        width="170"
        height="20"
        rx="9"
        fill={fill}
        opacity="0.75"
        transform="rotate(0.8 100 48)"
      />
    </svg>
  );
}

/** The four-point sparkle from the drawings. */
export function Sparkle({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`}>
      <path
        d="M12 1.5C12.9 8.3 15.7 11.1 22.5 12C15.7 12.9 12.9 15.7 12 22.5C11.1 15.7 8.3 12.9 1.5 12C8.3 11.1 11.1 8.3 12 1.5Z"
        fill="var(--color-red-600)"
        stroke="var(--color-zinc-900)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A wobbly marker line, used instead of a ruler-straight border. */
export function MarkerRule({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 8"
      preserveAspectRatio="none"
      className={`pointer-events-none block h-2 w-full ${className}`}
    >
      <path
        d="M0 4.5 C 120 2.5, 260 6, 400 4 S 680 2.2, 820 4.6 S 1080 6.2, 1200 3.6"
        fill="none"
        stroke="var(--color-zinc-900)"
        strokeOpacity="0.28"
        strokeWidth="2.2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
