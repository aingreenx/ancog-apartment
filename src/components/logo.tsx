import Image from "next/image";
import houseMark from "@/assets/brand/house-mark.webp";

// The Ancog Apartment mark is the hand-drawn house (brand/source/house.jpg), shown in a
// small ink-outlined tile, next to the name.

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <Image
      src={houseMark}
      alt=""
      sizes="64px"
      className={`ink shrink-0 rounded-[0.8rem] object-cover ${className}`}
      priority
    />
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark className={size === "lg" ? "h-16 w-16" : "h-10 w-10"} />
      <span
        className={`leading-none font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 ${
          size === "lg" ? "text-3xl" : "text-lg"
        }`}
      >
        Ancog <span className="text-red-700 dark:text-red-400">Apartment</span>
      </span>
    </span>
  );
}
