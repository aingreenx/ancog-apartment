import Image from "next/image";
import Link from "next/link";
import apartmentRow from "@/assets/brand/apartment-row.jpg";
import { Logo } from "@/components/logo";

// Sign-in and password pages: the drawing of the building beside (laptop) or above
// (phone) an ink-outlined card.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-4 py-8 lg:grid-cols-2 lg:gap-12 lg:py-12">
      <div className="flex flex-col items-center gap-4 lg:items-start">
        <Link
          href="/"
          aria-label="Ancog Apartment, home page"
          className="flex min-h-tap items-center"
        >
          <Logo size="lg" />
        </Link>
        <Image
          src={apartmentRow}
          alt=""
          priority
          placeholder="blur"
          sizes="(min-width: 1024px) 560px, 90vw"
          className="h-auto w-full max-w-md mix-blend-multiply [mask-image:radial-gradient(ellipse_at_center,black_62%,transparent_98%)] lg:max-w-none dark:mix-blend-normal dark:rounded-card"
        />
      </div>
      <div className="ink mx-auto flex w-full max-w-md flex-col gap-6 rounded-card bg-white p-6 sm:p-8 dark:bg-zinc-900">
        {children}
      </div>
    </main>
  );
}
