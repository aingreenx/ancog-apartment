import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import apartmentRow from "@/assets/brand/apartment-row.jpg";
import { MarkerRule, Sparkle, Swatch } from "@/components/doodles";
import { Logo } from "@/components/logo";
import { buttonStyles } from "@/components/ui/button";
import { formatPeso } from "@/lib/money";
import {
  getPublicContact,
  getPublicRooms,
  rentTiers,
  roomList,
  type PublicContact,
  type PublicRoom,
} from "@/lib/public/landing";
import { MobileMenu } from "./_landing/mobile-menu";

export const metadata: Metadata = {
  title: { absolute: "Ancog Apartment · Rooms for rent in Salvacion, Davao del Norte" },
  description:
    "13 rooms for rent in Salvacion, Davao del Norte, each with its own electric meter. Pay rent and electricity in cash or by GCash and see every bill on your phone.",
};

const container = "mx-auto w-full max-w-6xl px-4 sm:px-6";

// ---- Live pieces (read when the page is opened) ---------------------------------------

async function FreeRoomsLine() {
  const rooms = await getPublicRooms();
  if (!rooms) return null;
  const free = rooms.filter((r) => r.vacant).length;
  const cheapest = Math.min(...rooms.map((r) => r.rent));
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-lg">
      <span
        className={`ink inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-extrabold ${
          free > 0 ? "bg-sage text-emerald-900" : "bg-zinc-100 text-zinc-800"
        }`}
      >
        {free > 0 && <Sparkle className="h-4 w-4" />}
        {free === 0
          ? "All rooms are taken right now"
          : `${free} room${free === 1 ? "" : "s"} free right now`}
      </span>
      <span className="font-semibold text-zinc-700 dark:text-zinc-300">
        {rooms.length} rooms, from {formatPeso(cheapest)} a month
      </span>
    </p>
  );
}

/** One room as a little drawn door: terracotta and open for rent, or plain when taken. */
function DoorTile({ room }: { room: PublicRoom }) {
  return (
    <li
      className={`ink flex flex-col items-center gap-1.5 rounded-control px-2 pt-3 pb-2 ${
        room.vacant ? "bg-white" : "bg-zinc-100 dark:bg-zinc-900"
      }`}
    >
      <svg aria-hidden viewBox="0 0 40 56" className="h-12 w-9">
        <rect
          x="2"
          y="2"
          width="36"
          height="52"
          rx="3"
          fill={room.vacant ? "var(--color-red-600)" : "var(--color-white)"}
          stroke="var(--color-zinc-900)"
          strokeWidth="3"
        />
        <rect
          x="8"
          y="8"
          width="24"
          height="40"
          rx="2"
          fill="none"
          stroke="var(--color-zinc-900)"
          strokeWidth="2"
          opacity={room.vacant ? 0.55 : 0.35}
        />
        <circle cx="28" cy="30" r="2.6" fill="var(--color-zinc-900)" />
      </svg>
      <span className="text-lg leading-none font-extrabold tabular-nums">{room.number}</span>
      <span
        className={`text-xs font-extrabold ${room.vacant ? "text-emerald-800 dark:text-emerald-300" : "text-zinc-600 dark:text-zinc-400"}`}
      >
        {room.vacant ? "Free" : "Taken"}
      </span>
    </li>
  );
}

async function RoomsAndRent() {
  const rooms = await getPublicRooms();
  if (!rooms) {
    return (
      <p className="text-lg text-zinc-700 dark:text-zinc-300">
        Room availability can&apos;t be shown right now. Ask us directly below.
      </p>
    );
  }
  const tiers = rentTiers(rooms);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <ul className="flex flex-col gap-4">
        {tiers.map((t, i) => (
          <li key={t.rent} className="ink rounded-card bg-white p-6 dark:bg-zinc-900">
            <p className="text-5xl font-extrabold tracking-tight tabular-nums">
              <span className="relative isolate">
                <Swatch tone={i === 0 ? "butter" : "sage"} />
                {formatPeso(t.rent)}
              </span>
              <span className="text-lg font-bold text-zinc-700 dark:text-zinc-300"> a month</span>
            </p>
            <p className="mt-3 text-lg text-zinc-800 dark:text-zinc-200">
              Room{t.rooms.length === 1 ? "" : "s"} {roomList(t.rooms.map((r) => r.number))}
            </p>
            <p
              className={`mt-1 font-extrabold ${t.free > 0 ? "text-emerald-800 dark:text-emerald-300" : "text-zinc-600 dark:text-zinc-400"}`}
            >
              {t.free > 0 ? `${t.free} free now` : "None free now"}
            </p>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-4">
        <h3 className="text-xl">Which rooms are free</h3>
        <ul className="grid grid-cols-4 gap-2.5 sm:grid-cols-7 lg:grid-cols-5 xl:grid-cols-7">
          {rooms.map((r) => (
            <DoorTile key={r.number} room={r} />
          ))}
        </ul>
        <p className="text-zinc-800 dark:text-zinc-200">
          When you move in, you pay an advance and a deposit. The amounts are agreed with the owner.
        </p>
      </div>
    </div>
  );
}

function ContactButtons({ contact, layout }: { contact: PublicContact; layout: "row" | "bar" }) {
  const bar = layout === "bar";
  const grow = bar ? "flex-1" : "";
  return (
    <>
      {contact.phone && (
        <>
          <a href={`tel:${contact.phone}`} className={`${buttonStyles()} ${grow}`}>
            Call
          </a>
          <a
            href={`sms:${contact.phone}`}
            className={`${buttonStyles({ variant: "secondary" })} ${grow}`}
          >
            Text
          </a>
        </>
      )}
      {(!bar || !contact.phone) && (
        <a
          href={contact.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonStyles({ variant: contact.phone ? "secondary" : "primary" })} ${grow}`}
        >
          Get directions
        </a>
      )}
      {!bar && contact.facebook && (
        <a
          href={contact.facebook}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonStyles({ variant: "secondary" })}
        >
          Message us on Facebook
        </a>
      )}
    </>
  );
}

async function Visit() {
  const contact = await getPublicContact();
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col gap-8">
        <p className="text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
          <span className="relative isolate">
            <Swatch tone="sage" />
            {contact.address}
          </span>
        </p>
        {contact.phoneDisplay ? (
          <p className="text-xl text-zinc-800 dark:text-zinc-200">
            Call or text{" "}
            <a href={`tel:${contact.phone}`} className="font-extrabold underline">
              {contact.phoneDisplay}
            </a>{" "}
            to ask about a room or to visit.
          </p>
        ) : (
          <p className="text-xl text-zinc-800 dark:text-zinc-200">
            Drop by and ask for the owner to see a free room.
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <ContactButtons contact={contact} layout="row" />
        </div>
      </div>
      {/* Google's own map, so visitors can see exactly where the building is. */}
      <div className="ink overflow-hidden rounded-card bg-zinc-100 dark:bg-zinc-900">
        <iframe
          title={`Map: Ancog Apartment, ${contact.address}`}
          src={contact.mapEmbed}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block aspect-[4/3] w-full border-0 lg:aspect-[5/4]"
        />
      </div>
    </div>
  );
}

/** Phones: the main action stays in reach at the bottom of the screen. */
async function PhoneActionBar() {
  const contact = await getPublicContact();
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 bg-zinc-50/95 backdrop-blur sm:hidden dark:bg-zinc-950/95">
      <MarkerRule />
      <div className="flex gap-2 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <ContactButtons contact={contact} layout="bar" />
      </div>
    </div>
  );
}

// ---- Static pieces ----------------------------------------------------------------------

/** A phone showing the tenant screen, as live HTML (example numbers). */
function PhonePreview() {
  return (
    <div
      aria-label="Example of the tenant screen on a phone"
      role="img"
      className="mx-auto w-full max-w-[19rem] rotate-[1.5deg] rounded-[2.4rem] border-[3px] border-zinc-900 bg-zinc-50 p-4 shadow-raised"
    >
      <div className="flex flex-col gap-3 text-left text-zinc-900" aria-hidden>
        <div className="mx-auto h-1.5 w-16 rounded-full bg-zinc-900/80" />
        <p className="text-2xl font-extrabold">Good morning, Juana</p>
        <div className="ink rounded-2xl bg-red-50 p-4">
          <p className="text-sm font-extrabold text-red-800">Total to pay</p>
          <p className="text-4xl font-extrabold tabular-nums">₱945</p>
          <span className="ink mt-2 inline-flex min-h-9 items-center rounded-xl bg-blue-700 px-3 text-sm font-bold text-white">
            Pay with GCash
          </span>
        </div>
        <div className="ink rounded-2xl bg-white p-3">
          <p className="font-extrabold">Electricity, Nov 14</p>
          <p className="mt-1 rounded-lg bg-butter/70 px-2 py-1 text-xs font-semibold tabular-nums">
            10,838 − 10,775 = <strong>63 kWh</strong> × ₱15 = ₱945
          </p>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  {
    title: "Rent is due on your move-in day",
    body: "Moved in on the 14th? Rent is due on the 14th of every month. The app reminds you three days before.",
  },
  {
    title: "Electricity from your own meter",
    body: "Every room has its own meter. It is read once a month and you pay only for what you used, at the rate on the electric bill.",
  },
  {
    title: "Pay in cash or by GCash",
    body: "Send by GCash from your phone or pay in person. Every payment gets a receipt you can open or download any time.",
  },
];

const NAV: [href: string, label: string][] = [
  ["#rooms", "Rooms"],
  ["#bills", "How billing works"],
  ["#visit", "Contact"],
];

/**
 * Closing section: roof green with the drawing of the building standing on its top edge,
 * then everything needed to visit or get in touch.
 */
async function SiteFooter() {
  const [contact, rooms] = await Promise.all([getPublicContact(), getPublicRooms()]);
  const free = rooms?.filter((r) => r.vacant).length ?? null;
  const cheapest = rooms && rooms.length > 0 ? Math.min(...rooms.map((r) => r.rent)) : null;
  const heading = "text-base font-extrabold text-emerald-100";
  const link =
    "inline-flex min-h-tap items-center font-bold text-white underline decoration-white/50 underline-offset-4 hover:decoration-white focus-visible:outline-white";

  return (
    <footer className="mt-[clamp(10rem,36vw,18rem)] bg-emerald-800 text-white dark:bg-emerald-950">
      {/* The building stands on the green: its ground line sits on the footer's top edge. */}
      <div className="relative mx-auto w-[min(34rem,88vw)]">
        <Image
          src={apartmentRow}
          alt=""
          sizes="(min-width: 640px) 544px, 88vw"
          className="footer-building absolute bottom-0 left-0 h-auto w-full translate-y-[22%]"
        />
      </div>

      <div
        className={`${container} grid gap-x-8 gap-y-8 pt-16 pb-10 sm:grid-cols-2 sm:pt-20 lg:grid-cols-3`}
      >
        <div className="flex flex-col gap-1.5">
          <h2 className={heading}>Find us</h2>
          <p className="text-lg font-bold">{contact.address}</p>
          <a href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" className={link}>
            Get directions
          </a>
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className={heading}>Contact</h2>
          {contact.phone ? (
            <>
              <a href={`tel:${contact.phone}`} className={`${link} text-lg`}>
                {contact.phoneDisplay}
              </a>
              <p className="text-emerald-50">Call or text to ask about a room.</p>
            </>
          ) : (
            <p className="text-emerald-50">Drop by and ask for the owner.</p>
          )}
          {contact.facebook && (
            <a href={contact.facebook} target="_blank" rel="noopener noreferrer" className={link}>
              Message us on Facebook
            </a>
          )}
        </div>

        {free !== null && cheapest !== null && (
          <div className="flex flex-col gap-1.5">
            <h2 className={heading}>Rooms</h2>
            <p className="text-lg font-bold">
              {free === 0
                ? "All rooms are taken right now"
                : `${free} room${free === 1 ? "" : "s"} free right now`}
            </p>
            <p className="text-emerald-50">Rooms from {formatPeso(cheapest)}/month</p>
          </div>
        )}
      </div>

      <div className={container}>
        <div className="flex flex-col gap-1 border-t border-white/20 pt-6 pb-28 text-sm text-emerald-50 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
          <p>© 2026 Ancog Apartment</p>
          <Link href="/login" className={`${link} text-sm`}>
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <>
      <header className="sticky top-0 z-30 bg-zinc-50/92 backdrop-blur dark:bg-zinc-950/92">
        <div className={`${container} flex h-[4.25rem] items-center justify-between gap-3`}>
          <Link
            href="/"
            aria-label="Ancog Apartment, top of the page"
            className="flex min-h-tap shrink-0 items-center rounded-control"
          >
            <Logo />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
              {NAV.map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="flex min-h-tap items-center rounded-full px-3 font-bold text-zinc-800 hover:bg-butter/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {label}
                </a>
              ))}
              <Link
                href="/login"
                className="flex min-h-tap items-center px-3 font-bold text-zinc-700 underline decoration-zinc-900/30 hover:decoration-zinc-900 dark:text-zinc-300"
              >
                Sign in
              </Link>
            </nav>
            <a
              href="#visit"
              className={`${buttonStyles({ variant: "accent", size: "sm" })} min-h-tap px-3 whitespace-nowrap sm:px-3.5`}
            >
              Ask about a room
            </a>
            <MobileMenu links={NAV} />
          </div>
        </div>
        <MarkerRule />
      </header>

      <main className="flex-1">
        {/* Hero: the drawing of the building leads. */}
        <section
          className={`${container} landing-enter grid min-h-[calc(100svh-4rem)] items-center gap-8 py-10 lg:grid-cols-2 lg:gap-12`}
        >
          <div className="flex flex-col gap-6">
            <h1 className="text-5xl leading-[1.02] sm:text-6xl">
              Rooms for rent in{" "}
              <span className="relative isolate whitespace-nowrap">
                <Swatch />
                Salvacion
              </span>
              , Davao del Norte
            </h1>
            <p className="max-w-xl text-xl text-zinc-800 dark:text-zinc-200">
              Ancog Apartment is a family-run building of 13 rooms. Each room has its own electric
              meter, and every bill and receipt is on your phone.
            </p>
            <Suspense fallback={<p className="h-9" aria-hidden />}>
              <FreeRoomsLine />
            </Suspense>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#visit" className={buttonStyles({ variant: "accent" })}>
                Ask about a room
              </a>
              <a href="#rooms" className={buttonStyles({ variant: "secondary" })}>
                See rooms and rent
              </a>
            </div>
          </div>
          <Image
            src={apartmentRow}
            alt="Drawing of Ancog Apartment: a row of rooms with a green roof and terracotta doors"
            priority
            placeholder="blur"
            sizes="(min-width: 1024px) 680px, 100vw"
            className="h-auto w-full mix-blend-multiply [mask-image:radial-gradient(ellipse_at_center,black_62%,transparent_98%)] dark:rounded-card dark:mix-blend-normal"
          />
        </section>

        {/* Rooms */}
        <section
          id="rooms"
          aria-labelledby="rooms-heading"
          className="scroll-mt-16 border-y-[1.5px] border-zinc-900/85 bg-zinc-100/70 py-20 dark:border-zinc-700 dark:bg-zinc-900"
        >
          <div className={`${container} flex flex-col gap-10`}>
            <div className="max-w-2xl">
              <h2 id="rooms-heading" className="text-4xl sm:text-5xl">
                Rooms and monthly rent
              </h2>
              <p className="mt-3 text-lg text-zinc-800 dark:text-zinc-200">
                Two rent levels, shown as they are today. Electricity is billed separately from your
                room&apos;s meter.
              </p>
            </div>
            <Suspense
              fallback={
                <div className="h-72 animate-pulse rounded-card bg-zinc-200/60 dark:bg-zinc-800" />
              }
            >
              <RoomsAndRent />
            </Suspense>
          </div>
        </section>

        {/* Bills */}
        <section id="bills" aria-labelledby="bills-heading" className="scroll-mt-16 py-20">
          <div className={`${container} grid items-center gap-14 lg:grid-cols-2`}>
            <div className="flex flex-col gap-8">
              <h2 id="bills-heading" className="text-4xl sm:text-5xl">
                How rent and electricity bills work
              </h2>
              <ol className="flex flex-col gap-7">
                {STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span
                      aria-hidden
                      className="ink flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-butter text-lg font-extrabold text-zinc-900"
                    >
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-xl">{s.title}</h3>
                      <p className="mt-1 text-lg text-zinc-800 dark:text-zinc-200">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <PhonePreview />
          </div>
        </section>

        {/* Visit */}
        <section
          id="visit"
          aria-labelledby="visit-heading"
          className="scroll-mt-16 border-t-[1.5px] border-zinc-900/85 py-20 dark:border-zinc-700"
        >
          <div className={`${container} flex flex-col gap-6`}>
            <h2
              id="visit-heading"
              className="flex items-center gap-2 text-2xl text-red-700 dark:text-red-400"
            >
              <Sparkle className="h-6 w-6" />
              Visit Ancog Apartment
            </h2>
            <Suspense fallback={<p className="h-40" aria-hidden />}>
              <Visit />
            </Suspense>
          </div>
        </section>
      </main>

      <Suspense fallback={<div className="h-64 bg-emerald-800" aria-hidden />}>
        <SiteFooter />
      </Suspense>

      <Suspense fallback={null}>
        <PhoneActionBar />
      </Suspense>
    </>
  );
}
