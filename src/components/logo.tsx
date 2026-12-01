import Image from "next/image";
import houseMark from "@/assets/brand/house-mark.webp";
import { Swatch } from "./doodles";

// The Ancog Apartment logo: the hand-drawn house (brand/source/house.jpg) as a small
// rounded tile, next to the name in ink with a butter marker stroke behind "Ancog".

export function LogoMark({ className = "h-12 w-12 sm:h-14 sm:w-14" }: { className?: string }) {
  return (
    <Image
      src={houseMark}
      alt=""
      sizes="(min-width: 640px) 56px, 48px"
      className={`shrink-0 rounded-[0.9rem] object-cover ${className}`}
      priority
    />
  );
}

export function Logo({ size = "md", stack = false }: { size?: "md" | "lg"; stack?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={size === "lg" ? "h-16 w-16" : "h-12 w-12 sm:h-14 sm:w-14"} />
      <span
        className={`font-extrabold tracking-tight whitespace-nowrap text-zinc-900 dark:text-zinc-100 ${
          size === "lg"
            ? "text-3xl leading-none"
            : stack
              ? // Landing on narrow phones: a deliberate two-line name, so the header fits.
                "flex flex-col text-lg leading-[1.05] sm:block sm:text-xl sm:leading-none"
              : "text-lg leading-none sm:text-xl"
        }`}
      >
        <span className="relative isolate self-start">
          <Swatch />
          Ancog
        </span>{" "}
        <span className={stack && size !== "lg" ? "text-sm sm:text-xl" : ""}>Apartment</span>
      </span>
    </span>
  );
}
