import { Logo } from "@/components/logo";

// Shared frame for sign-in and password pages: the logo above a raised card.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo size="lg" />
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-card border border-zinc-200/70 bg-white p-6 shadow-raised dark:border-zinc-800 dark:bg-zinc-900">
        {children}
      </div>
    </main>
  );
}
