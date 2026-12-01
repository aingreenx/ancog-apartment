import { DEMO_BANNER_TEXT, isDemoMode } from "@/lib/demo";

/** Slim strip at the top of every page on the public demo (NEXT_PUBLIC_DEMO_MODE=true). */
export function DemoBanner({ demo = isDemoMode() }: { demo?: boolean }) {
  if (!demo) return null;
  return (
    <div
      role="note"
      className="bg-butter px-4 py-1 text-center text-xs font-semibold text-zinc-900"
    >
      {DEMO_BANNER_TEXT}
    </div>
  );
}
