import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

// Ink outline (15:1 on the field) so the box is visible to everyone; 44 px tall;
// 16 px text so iPhones don't zoom in on focus.
export const inputStyles =
  "ink min-h-tap w-full rounded-control bg-white px-3 py-2 text-base font-normal text-zinc-900 placeholder:text-zinc-500 focus-visible:border-emerald-700 disabled:bg-zinc-100 aria-[invalid=true]:border-red-700 dark:bg-zinc-900 dark:text-zinc-100";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputStyles} ${className}`} {...props} />;
}

export function Select({ className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${inputStyles} ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${inputStyles} ${className}`} {...props} />;
}
