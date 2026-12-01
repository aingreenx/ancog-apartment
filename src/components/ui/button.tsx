import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "gcash";
export type ButtonSize = "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white hover:bg-brand-hover dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300",
  secondary:
    "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
  // GCash's own blue, so tenants recognise where the money goes.
  gcash: "bg-blue-700 text-white shadow-card hover:bg-blue-800",
  danger: "bg-red-700 text-white hover:bg-red-800 dark:bg-red-400 dark:text-zinc-950",
  ghost:
    "text-zinc-700 underline-offset-4 hover:bg-zinc-100 hover:underline dark:text-zinc-300 dark:hover:bg-zinc-800",
};

const sizes: Record<ButtonSize, string> = {
  // 44 px tall: comfortable for thumbs.
  md: "min-h-tap px-5 py-2 text-base font-bold",
  sm: "min-h-10 px-3.5 py-1.5 text-sm font-semibold",
};

/** Class names for a button, or for a link that looks like one. */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className = "",
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`.trim();
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonStyles({ variant, size, className })} {...props} />;
}
