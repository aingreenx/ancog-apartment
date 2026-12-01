export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

// Little stickers: an ink outline and the drawings' swatch colours.
const tones: Record<BadgeTone, string> = {
  neutral: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  success: "bg-sage text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  warning: "bg-butter text-zinc-900 dark:bg-amber-950 dark:text-amber-200",
  danger: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  info: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
};

/** A small status label ("Paid", "Overdue"…). The words carry the meaning, not the color. */
export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-zinc-900/70 px-2 py-0.5 text-xs font-bold whitespace-nowrap dark:border-zinc-600 ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
