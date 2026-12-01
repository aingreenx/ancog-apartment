"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/** Phones: a Menu button that opens the section links and Sign in. */
export function MobileMenu({ links }: { links: [href: string, label: string][] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="landing-menu"
        onClick={() => setOpen((v) => !v)}
        className="ink flex size-tap items-center justify-center rounded-control bg-white dark:bg-zinc-900"
      >
        <span className="sr-only">{open ? "Close menu" : "Menu"}</span>
        <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h11" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </svg>
      </button>
      {open && (
        <nav
          id="landing-menu"
          aria-label="Sections"
          className="ink absolute top-full right-0 mt-2 flex w-60 flex-col rounded-card bg-white p-2 shadow-raised dark:bg-zinc-900"
        >
          {links.map(([href, label]) => (
            <a
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="flex min-h-tap items-center rounded-control px-3 font-bold hover:bg-butter/60 dark:hover:bg-zinc-800"
            >
              {label}
            </a>
          ))}
          <Link
            href="/login"
            className="flex min-h-tap items-center rounded-control px-3 font-bold text-zinc-700 underline hover:bg-butter/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Sign in
          </Link>
        </nav>
      )}
    </div>
  );
}
