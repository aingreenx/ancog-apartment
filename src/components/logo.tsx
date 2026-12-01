// The Ancog Apartment mark: a cream house with a terracotta roof and a green door on
// the deep green tile. The same drawing makes the app icons (scripts/make-icons.mjs).

export const LOGO_PATHS = {
  roof: "M50 17 L84 46 Q86 48 83.5 50 L79 50 L50 26 L21 50 L16.5 50 Q14 48 16 46 Z",
  house: "M27 48 L50 29 L73 48 L73 79 Q73 83 69 83 L31 83 Q27 83 27 79 Z",
  door: "M44 83 L44 64 Q44 58 50 58 Q56 58 56 64 L56 83 Z",
  window: "M32 57 h7 v7 h-7 Z M61 57 h7 v7 h-7 Z",
};

export function LogoMark({ className = "h-9 w-9", title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect width="100" height="100" rx="26" fill="#14452F" />
      <path d={LOGO_PATHS.house} fill="#F9F9F6" />
      <path d={LOGO_PATHS.roof} fill="#C05746" />
      <path d={LOGO_PATHS.door} fill="#14452F" />
      <path d={LOGO_PATHS.window} fill="#C05746" opacity="0.85" />
    </svg>
  );
}

/** Mark + name, for headers and the login page. */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={size === "lg" ? "h-14 w-14" : "h-9 w-9"} />
      <span
        className={`leading-none font-extrabold tracking-tight text-emerald-700 dark:text-emerald-300 ${
          size === "lg" ? "text-3xl" : "text-lg"
        }`}
      >
        Ancog
        <span className="font-semibold text-red-700 dark:text-red-400"> Apartment</span>
      </span>
    </span>
  );
}
