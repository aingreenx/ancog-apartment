import Image from "next/image";
import houseMark from "@/assets/brand/house-mark.webp";
import { Swatch } from "./doodles";

// The Ancog Apartment logo: the hand-drawn house (brand/source/house.jpg) in a small
// ink-outlined tile, next to the name in ink with a butter marker stroke behind "Ancog".

export function LogoMark({ className = "h-12 w-12 sm:h-14 sm:w-14" }: { className?: string }) {
  return (
    <Image
      src={houseMark}
      alt=""
      sizes="(min-width: 640px) 56px, 48px"
      className={`ink shrink-0 rounded-[0.9rem] object-cover ${className}`}
      priority
    />
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={size === "lg" ? "h-16 w-16" : "h-12 w-12 sm:h-14 sm:w-14"} />
      {/* On narrow phones the name stacks on two lines so the header fits. */}
      <span
        className={`font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 ${
          size === "lg"
            ? "text-3xl leading-none"
            : "flex flex-col text-lg leading-[1.05] sm:block sm:text-xl sm:leading-none"
        }`}
      >
        <span className="relative isolate self-start">
          <Swatch />
          Ancog
        </span>{" "}
        <span className={size === "lg" ? "" : "text-sm sm:text-xl"}>Apartment</span>
      </span>
    </span>
  );
}
