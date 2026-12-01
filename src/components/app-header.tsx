import { Suspense } from "react";
import { BottomNav, TopNav, type NavItem } from "./app-nav";
import { MarkerRule } from "./doodles";
import { NotificationBell } from "./notifications";
import { SiteHeader } from "./site-header";
import { UserMenu } from "./user-menu";

/**
 * Header for the signed-in areas (admin and tenant): the shared site header with the
 * section links (laptop), the bell and the account menu. On phones the links move to
 * the bottom tab bar (AppBottomNav).
 */
export function AppHeader({ home, nav }: { home: string; nav: NavItem[] }) {
  return (
    <SiteHeader homeHref={home} className="print:hidden">
      <nav aria-label="Main" className="hidden lg:block">
        <Suspense fallback={null}>
          <TopNav items={nav} />
        </Suspense>
      </nav>
      <Suspense fallback={<span className="size-tap" />}>
        <NotificationBell />
      </Suspense>
      <Suspense fallback={<span className="h-9 w-9 rounded-full bg-zinc-200 dark:bg-zinc-800" />}>
        <UserMenu />
      </Suspense>
    </SiteHeader>
  );
}

/** Phones: the same links as tabs at the bottom of the screen. */
export function AppBottomNav({ nav }: { nav: NavItem[] }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 bg-zinc-50 pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden dark:bg-zinc-950"
    >
      <MarkerRule className="absolute inset-x-0 bottom-full translate-y-1/2" />
      <Suspense fallback={null}>
        <BottomNav items={nav} />
      </Suspense>
    </nav>
  );
}
