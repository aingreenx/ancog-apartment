import { AppBottomNav, AppHeader } from "@/components/app-header";
import { ADMIN_NAV } from "@/components/nav-items";
import { HEADER_CONTAINER } from "@/components/site-header";

// Shared shell for every /admin page. It holds no auth logic: each page calls
// requireUser("admin") itself, because layouts don't re-run on navigation.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col">
      <AppHeader home="/admin" nav={ADMIN_NAV} />
      <main className={`${HEADER_CONTAINER} flex-1 pt-8 pb-24 lg:pb-10`}>{children}</main>
      <AppBottomNav nav={ADMIN_NAV} />
    </div>
  );
}
