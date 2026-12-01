import Link from "next/link";
import { MarkerRule } from "./doodles";
import { Logo } from "./logo";

/** The wide container every header uses, whatever the page content's width. */
export const HEADER_CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6";

/**
 * The one header for the whole app (landing, admin, tenant): same height, container,
 * logo position and hand-drawn divider everywhere. Each area passes its own right side.
 */
export function SiteHeader({
  homeHref,
  stackName = false,
  className = "",
  children,
}: {
  homeHref: string;
  /** Landing on narrow phones: put "Apartment" on a second line to make room. */
  stackName?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <header
      data-sticky-header
      className={`sticky top-0 z-30 bg-zinc-50 dark:bg-zinc-950 ${className}`}
    >
      <div className={`${HEADER_CONTAINER} flex h-[4.25rem] items-center justify-between gap-3`}>
        <Link
          href={homeHref}
          aria-label="Ancog Apartment home"
          className="flex min-h-tap shrink-0 items-center rounded-control"
        >
          <Logo stack={stackName} />
        </Link>
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">{children}</div>
      </div>
      {/* Drawn across the header's bottom edge, so the page starts right at the line. */}
      <MarkerRule className="absolute inset-x-0 top-full -translate-y-1/2" />
    </header>
  );
}
