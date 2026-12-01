import { Swatch } from "./doodles";

// The name is the logo: "Ancog Apartment" in ink, with a butter marker stroke behind
// "Ancog". Next to it, a simplified house drawn to stay readable at 32–40 px. The full
// hand-drawn illustrations live in the page itself (hero, sign-in, footer).

export function HouseGlyph({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 40" className={`shrink-0 ${className}`}>
      <rect
        x="9"
        y="17"
        width="22"
        height="17"
        rx="1.5"
        fill="var(--color-white)"
        stroke="var(--color-zinc-900)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 19.5 L20 6 L35.5 19.5 Z"
        fill="var(--color-emerald-700)"
        stroke="var(--color-zinc-900)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect
        x="16"
        y="23.5"
        width="8"
        height="10.5"
        rx="1"
        fill="var(--color-red-600)"
        stroke="var(--color-zinc-900)"
        strokeWidth="2"
      />
      <rect
        x="25.5"
        y="22"
        width="4"
        height="4"
        fill="var(--color-sage)"
        stroke="var(--color-zinc-900)"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2">
      <HouseGlyph className={size === "lg" ? "h-12 w-12" : "h-9 w-9"} />
      {/* On narrow phones the name stacks on two lines so the header fits. */}
      <span
        className={`font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 ${
          size === "lg"
            ? "text-3xl leading-none"
            : "flex flex-col text-lg leading-[1.05] sm:block sm:text-xl sm:leading-none"
        }`}
      >
        <span className="relative isolate self-start">
          <Swatch />
          Ancog
        </span>{" "}
        <span className={size === "lg" ? "" : "text-sm sm:text-xl"}>Apartment</span>
      </span>
    </span>
  );
}
