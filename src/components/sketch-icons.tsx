// Small hand-drawn style icons, in the drawings' language: a marker fill laid down a
// little off the ink outline, round line ends, a slight wobble.

type IconProps = { className?: string };

const INK = "var(--color-zinc-900)";
const ink = {
  fill: "none",
  stroke: INK,
  strokeWidth: 2.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Calendar with the due day marked: rent is due on your move-in day. */
export function CalendarIcon({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <path
        d="M9.5 12.5h30l.5 27.5H8.5z"
        fill="var(--color-butter)"
        transform="translate(1.5 1.5)"
      />
      <path d="M8 13.5c9-.6 21-.8 31.6-.2l.2 25.9c-10.6.5-21.4.4-31.4-.1z" {...ink} />
      <path
        d="M8.4 13.4c10-.7 21.2-.6 31.2 0l.1 6.4c-10.3.4-21 .3-31.2 0z"
        fill="var(--color-red-600)"
      />
      <path d="M8.4 13.4c10-.7 21.2-.6 31.2 0l.1 6.4c-10.3.4-21 .3-31.2 0z" {...ink} />
      <path d="M16 9.5v7M32 9.3v7.2" {...ink} />
      <path d="M15 26.5h2.5M23 26.4h2.5M31 26.6h2" {...ink} strokeWidth={2.2} />
      <path d="M15 33h2.5M31 33.1h2" {...ink} strokeWidth={2.2} />
      <path
        d="M21.2 30.8c2-1 4.6-.8 5.8.7 1.1 1.5.4 3.6-1.8 4.2-2.3.6-4.7-.3-5-2.1-.2-1.3.6-2.3 1.9-2.9"
        {...ink}
        stroke="var(--color-red-700)"
      />
    </svg>
  );
}

/** Electric meter with its dial: electricity from your own meter. */
export function MeterIcon({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <path d="M11 9.5h26.5l.5 30H10.5z" fill="var(--color-sage)" transform="translate(1.5 1.5)" />
      <path d="M10.6 9.6c8.8-.5 18-.6 26.8-.1l.3 29.8c-9 .5-18.2.5-27.2 0z" {...ink} />
      <path d="M15.2 26.5a8.9 8.9 0 0 1 17.7-.3" {...ink} />
      <path d="M24 26.3l4.2-5.4" {...ink} />
      <circle cx="24" cy="26.4" r="1.6" fill={INK} />
      <path d="M17 32.2h14" {...ink} strokeWidth={2.2} />
      <path d="M19 35.6h3M26 35.7h3" {...ink} strokeWidth={2} />
      <path
        d="M25.6 12.4l-3.4 4.6h3.6l-2.6 4"
        {...ink}
        stroke="var(--color-red-700)"
        strokeWidth={2.2}
      />
    </svg>
  );
}

/** Phone with a check: pay by GCash and get a receipt. */
export function PhoneIcon({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <rect x="15.5" y="6.5" width="18" height="35" rx="4" fill="var(--color-butter)" />
      <path
        d="M17.8 5.6c4.2-.3 9-.3 13 .1 1.6.2 2.5 1.2 2.6 2.8.4 9.8.4 20.6 0 30.6-.1 1.6-1.1 2.6-2.7 2.7-4.2.3-8.8.3-13-.1-1.6-.2-2.5-1.2-2.6-2.8-.3-10-.3-20.6 0-30.6.1-1.5 1.1-2.5 2.7-2.7z"
        {...ink}
      />
      <path d="M21.5 9.4h5" {...ink} strokeWidth={2} />
      <path
        d="M20 25.2l3.2 3.3 5.9-7"
        {...ink}
        stroke="var(--color-emerald-700)"
        strokeWidth={2.8}
      />
      <path d="M22.8 36.6h3.4" {...ink} strokeWidth={2} />
    </svg>
  );
}
