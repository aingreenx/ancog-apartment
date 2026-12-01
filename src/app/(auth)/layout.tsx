import Image from "next/image";
import Link from "next/link";
import apartmentRow from "@/assets/brand/apartment-row.webp";
import { Sparkle, Swatch } from "@/components/doodles";
import { Logo } from "@/components/logo";

// Sign-in and password pages. Laptop: the logo and the drawing on the left, the card on
// the right, tops aligned, centred as one group. Phone: logo, then the card, then a
// smaller drawing.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-[69rem] flex-1 flex-col overflow-x-clip px-4 py-4 sm:py-6 lg:py-10">
      <Link
        href="/"
        className="inline-flex min-h-tap items-center gap-1.5 self-start rounded-control font-bold text-zinc-700 underline decoration-zinc-900/30 underline-offset-4 hover:decoration-zinc-900 dark:text-zinc-300"
      >
        <span aria-hidden>←</span> Back to Ancog Apartment
      </Link>

      <div className="mt-4 grid flex-1 content-start gap-8 lg:mt-8 lg:grid-cols-[minmax(0,32rem)_minmax(0,27rem)] lg:items-start lg:justify-center lg:gap-16">
        {/* On phones this wrapper dissolves so the logo, card and drawing can reorder. */}
        <div className="contents lg:flex lg:flex-col lg:items-start lg:gap-4">
          <Link
            href="/"
            aria-label="Ancog Apartment, home page"
            className="order-1 flex min-h-tap items-center justify-self-center lg:order-none"
          >
            <Logo size="lg" />
          </Link>
          <Image
            src={apartmentRow}
            alt=""
            priority
            sizes="(min-width: 1024px) 560px, 70vw"
            className="order-3 mx-auto h-auto w-full max-w-xs lg:order-none lg:max-w-none dark:rounded-card dark:bg-zinc-50 dark:p-4"
          />
        </div>

        <div className="relative isolate order-2 mx-auto w-full max-w-md lg:order-none lg:max-w-none">
          {/* A marker swatch peeking out from behind the card's corner. */}
          <div aria-hidden className="absolute -right-5 -bottom-6 -z-10 h-20 w-52 rotate-[-5deg]">
            <Swatch tone="sage" className="!h-full !w-full" />
          </div>
          <div className="relative flex flex-col gap-6 rounded-card border-2 border-zinc-900 bg-zinc-50 p-6 sm:p-8 dark:border-zinc-600 dark:bg-zinc-900">
            {children}
          </div>
          {/* Two sparkles from the drawings, on the card's top corner. */}
          <Sparkle className="absolute -top-4 -right-3 h-8 w-8" />
          <Sparkle className="absolute -top-2.5 right-9 h-5 w-5" />
        </div>
      </div>
    </main>
  );
}
