import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { buttonStyles } from "@/components/ui/button";
import { formatPeso } from "@/lib/money";
import {
  getPublicContact,
  getPublicRooms,
  rentTiers,
  roomList,
  type PublicContact,
} from "@/lib/public/landing";
import { Building } from "./_landing/building";

export const metadata: Metadata = {
  title: { absolute: "Ancog Apartment · Rooms for rent in Salvacion, Davao del Norte" },
  description:
    "13 rooms for rent in Salvacion, Davao del Norte, each with its own electric meter. Pay rent and electricity in cash or by GCash and see every bill on your phone.",
};

const container = "mx-auto w-full max-w-6xl px-4 sm:px-6";

function mapsUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

// ---- Live pieces (read when the page is opened) ---------------------------------------

async function FreeRoomsLine() {
  const rooms = await getPublicRooms();
  if (!rooms) return null;
  const free = rooms.filter((r) => r.vacant);
  const cheapest = Math.min(...rooms.map((r) => r.rent));
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
      <span
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-base font-bold ${
          free.length > 0
            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
            : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
        }`}
      >
        <span
          aria-hidden
          className={`h-2.5 w-2.5 rounded-full ${free.length > 0 ? "bg-emerald-600" : "bg-zinc-500"}`}
        />
        {free.length === 0
          ? "All rooms are taken right now"
          : `${free.length} room${free.length === 1 ? "" : "s"} free right now`}
      </span>
      <span className="text-zinc-600 dark:text-zinc-400">
        {rooms.length} rooms, from {formatPeso(cheapest)} a month
      </span>
    </p>
  );
}

async function RoomsAndRent() {
  const rooms = await getPublicRooms();
  if (!rooms) {
    return (
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        Room availability can&apos;t be shown right now. Ask us directly below.
      </p>
    );
  }
  const tiers = rentTiers(rooms);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <ul className="flex flex-col gap-4">
        {tiers.map((t) => (
          <li
            key={t.rent}
            className="rounded-card border border-zinc-200/70 bg-white p-6 shadow-card dark:border-zinc-800 dark:bg-zinc-900"
          >
            <p className="text-4xl font-extrabold tracking-tight tabular-nums">
              {formatPeso(t.rent)}
              <span className="text-lg font-semibold text-zinc-600 dark:text-zinc-400">
                {" "}
                a month
              </span>
            </p>
            <p className="mt-1 text-zinc-700 dark:text-zinc-300">
              Room{t.rooms.length === 1 ? "" : "s"} {roomList(t.rooms.map((r) => r.number))}
            </p>
            <p
              className={`mt-3 font-bold ${t.free > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-600 dark:text-zinc-400"}`}
            >
              {t.free > 0 ? `${t.free} free now` : "None free now"}
            </p>
          </li>
        ))}
      </ul>

      <div>
        <h3 className="mb-3 text-lg">Which rooms are free</h3>
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-5">
          {rooms.map((r) => (
            <li
              key={r.number}
              className={`flex aspect-square flex-col items-center justify-center rounded-control text-center ${
                r.vacant
                  ? "bg-emerald-700 text-white shadow-card dark:bg-emerald-400 dark:text-zinc-950"
                  : "border border-dashed border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
              }`}
            >
              <span className="text-2xl font-extrabold tabular-nums">{r.number}</span>
              <span className="text-xs font-bold">{r.vacant ? "Free" : "Taken"}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-zinc-700 dark:text-zinc-300">
          When you move in, you pay an advance and a deposit. The amounts are agreed with the owner.
        </p>
      </div>
    </div>
  );
}

function ContactButtons({ contact, layout }: { contact: PublicContact; layout: "row" | "bar" }) {
  const bar = layout === "bar";
  const size = bar ? "flex-1" : "";
  return (
    <>
      {contact.phone && (
        <>
          <a href={`tel:${contact.phone}`} className={`${buttonStyles()} ${size}`}>
            Call
          </a>
          <a
            href={`sms:${contact.phone}`}
            className={`${buttonStyles({ variant: "secondary" })} ${size}`}
          >
            Text
          </a>
        </>
      )}
      {(!bar || !contact.phone) && (
        <a
          href={mapsUrl(contact.address)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonStyles({ variant: contact.phone ? "secondary" : "primary" })} ${size}`}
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
    <div className="flex flex-col gap-8">
      <p className="text-4xl leading-tight font-extrabold tracking-tight text-balance text-emerald-700 sm:text-6xl dark:text-emerald-300">
        {contact.address}
      </p>
      {contact.phoneDisplay ? (
        <p className="text-xl text-zinc-700 dark:text-zinc-300">
          Call or text{" "}
          <a href={`tel:${contact.phone}`} className="font-bold underline">
            {contact.phoneDisplay}
          </a>{" "}
          to ask about a room or to visit.
        </p>
      ) : (
        <p className="text-xl text-zinc-700 dark:text-zinc-300">
          Drop by and ask for the owner to see a free room.
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <ContactButtons contact={contact} layout="row" />
      </div>
    </div>
  );
}

/** Phones: the main action stays in reach at the bottom of the screen. */
async function PhoneActionBar() {
  const contact = await getPublicContact();
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-zinc-200/70 bg-zinc-50/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
      <ContactButtons contact={contact} layout="bar" />
    </div>
  );
}

// ---- Static pieces ----------------------------------------------------------------------

/** A phone showing the tenant home, as live HTML (example numbers). */
function PhonePreview() {
  return (
    <div
      aria-label="Example of the tenant screen"
      role="img"
      className="mx-auto w-full max-w-[19rem] rounded-[2.5rem] border-[10px] border-zinc-900 bg-zinc-50 p-4 shadow-raised dark:border-zinc-700"
    >
      <div className="flex flex-col gap-3 text-left" aria-hidden>
        <div className="flex items-center justify-between">
          <Logo />
        </div>
        <p className="text-2xl font-extrabold">Good morning, Juana</p>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">
          <p className="text-sm font-bold">Total to pay</p>
          <p className="text-3xl font-extrabold tabular-nums">₱945</p>
          <span className="mt-2 inline-flex min-h-9 items-center rounded-xl bg-blue-700 px-3 text-sm font-bold text-white">
            Pay with GCash
          </span>
        </div>
        <div className="rounded-2xl bg-white p-3 shadow-card">
          <p className="font-bold">Electricity, Nov 14</p>
          <p className="mt-1 rounded-lg bg-zinc-100 px-2 py-1 text-xs tabular-nums">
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

export default function LandingPage() {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-zinc-200/70 bg-zinc-50/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className={`${container} flex h-16 items-center justify-between gap-4`}>
          <Link
            href="/"
            aria-label="Ancog Apartment, top of the page"
            className="flex min-h-tap items-center"
          >
            <Logo />
          </Link>
          <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
            {[
              ["#rooms", "Rooms and rent"],
              ["#bills", "Bills"],
              ["#visit", "Visit"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-control px-3 py-2 font-semibold text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {label}
              </a>
            ))}
          </nav>
          <Link href="/login" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            Tenant sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 pb-24 sm:pb-0">
        {/* Hero */}
        <section
          className={`${container} landing-enter grid min-h-[calc(100svh-4rem)] items-center gap-10 py-12 lg:grid-cols-2`}
        >
          <div className="flex flex-col gap-6">
            <h1 className="text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
              Rooms for rent in Salvacion, Davao del Norte
            </h1>
            <p className="max-w-xl text-xl text-zinc-700 dark:text-zinc-300">
              Ancog Apartment is a family-run building of 13 rooms. Each room has its own electric
              meter, and every bill and receipt is on your phone.
            </p>
            <Suspense fallback={<p className="h-9" aria-hidden />}>
              <FreeRoomsLine />
            </Suspense>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#visit" className={buttonStyles()}>
                Ask about a room
              </a>
              <a href="#rooms" className={buttonStyles({ variant: "secondary" })}>
                See rooms and rent
              </a>
            </div>
          </div>
          <div className="relative">
            <div className="rounded-card bg-emerald-50 p-4 shadow-card sm:p-8 dark:bg-emerald-950">
              <Building className="h-auto w-full" />
            </div>
          </div>
        </section>

        {/* Rooms */}
        <section
          id="rooms"
          aria-labelledby="rooms-heading"
          className="scroll-mt-16 border-t border-zinc-200/70 bg-white py-20 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className={`${container} flex flex-col gap-10`}>
            <div className="max-w-2xl">
              <h2 id="rooms-heading" className="text-4xl">
                Rooms and monthly rent
              </h2>
              <p className="mt-3 text-lg text-zinc-700 dark:text-zinc-300">
                Two rent levels, shown as they are today. Electricity is billed separately from your
                room&apos;s meter.
              </p>
            </div>
            <Suspense
              fallback={
                <div className="h-72 animate-pulse rounded-card bg-zinc-100 dark:bg-zinc-800" />
              }
            >
              <RoomsAndRent />
            </Suspense>
          </div>
        </section>

        {/* Bills */}
        <section id="bills" aria-labelledby="bills-heading" className="scroll-mt-16 py-20">
          <div className={`${container} grid items-center gap-12 lg:grid-cols-2`}>
            <div className="flex flex-col gap-8">
              <h2 id="bills-heading" className="text-4xl">
                How rent and electricity bills work
              </h2>
              <ol className="flex flex-col gap-6">
                {STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span
                      aria-hidden
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-lg font-extrabold text-red-800 dark:bg-red-950 dark:text-red-300"
                    >
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-xl">{s.title}</h3>
                      <p className="mt-1 text-lg text-zinc-700 dark:text-zinc-300">{s.body}</p>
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
          className="scroll-mt-16 border-t border-zinc-200/70 bg-white py-20 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className={`${container} flex flex-col gap-6`}>
            <h2 id="visit-heading" className="text-2xl text-red-700 dark:text-red-400">
              Visit Ancog Apartment
            </h2>
            <Suspense fallback={<p className="h-40" aria-hidden />}>
              <Visit />
            </Suspense>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200/70 py-8 dark:border-zinc-800">
        <div
          className={`${container} flex flex-col gap-3 text-sm text-zinc-600 sm:flex-row sm:items-center sm:justify-between dark:text-zinc-400`}
        >
          <p>Ancog Apartment · Salvacion, Davao del Norte</p>
          <Link
            href="/login"
            className="inline-flex min-h-tap items-center font-semibold underline"
          >
            Tenant and admin sign in
          </Link>
        </div>
      </footer>

      <Suspense fallback={null}>
        <PhoneActionBar />
      </Suspense>
    </>
  );
}
