import { AppBottomNav, AppHeader } from "@/components/app-header";
import { PORTAL_NAV } from "@/components/nav-items";

// Phone-first shell for tenants. The header spans the same wide container as everywhere
// else; the page content stays narrow. Like /admin, it holds no auth logic: every page
// calls requireUser("tenant") itself.
export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader home="/portal" nav={PORTAL_NAV} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-8 pb-24 sm:px-6 lg:pb-10">
        {children}
      </main>
      <AppBottomNav nav={PORTAL_NAV} />
    </div>
  );
}
