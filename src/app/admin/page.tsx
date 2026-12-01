import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/app-nav";
import { Sparkle, Swatch } from "@/components/doodles";
import { InstallPrompt } from "@/components/install-prompt";
import { ICONS } from "@/components/nav-items";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { cardStyles } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/dal";
import { getDashboard, type DashboardData } from "@/lib/admin/dashboard";
import { formatDate, formatPeso } from "@/lib/money";
import { firstName, greeting } from "@/lib/ui/greeting";
import { RoomGrid } from "./_components/room-grid";

export const metadata: Metadata = { title: "Dashboard" };

/** The three things done every day, as big buttons (thumb-sized on a phone). */
function QuickActions() {
  const actions = [
    { href: "/admin/payments", label: "Record payment", icon: ICONS.wallet, primary: true },
    { href: "/admin/readings", label: "Record reading", icon: ICONS.meter, primary: false },
    { href: "/admin/move-in", label: "Move in", icon: ICONS.key, primary: false },
  ];
  return (
    <nav aria-label="Quick actions" className="grid grid-cols-3 gap-2 sm:flex sm:gap-3">
      {actions.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className={`${buttonStyles({ variant: a.primary ? "primary" : "secondary" })} flex-col gap-1 py-3 text-center text-sm leading-tight sm:flex-row sm:gap-2 sm:py-2 sm:text-base`}
        >
          <Icon d={a.icon} className="h-5 w-5" />
          {a.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * One labelled bar: collected out of billed this month, with the numbers spelled out.
 * Early in the month there may be no bills yet; then it says so and what comes next.
 */
function Progress({
  label,
  done,
  total,
  empty,
}: {
  label: string;
  done: number;
  total: number;
  empty: string;
}) {
  if (total === 0) {
    return (
      <div className="flex flex-col gap-0.5 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-zinc-600 dark:text-zinc-400">{empty}</span>
      </div>
    );
  }
  const pct = Math.min(100, Math.round((done / total) * 100));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-zinc-600 tabular-nums dark:text-zinc-400">
          {formatPeso(done)} of {formatPeso(total)} collected
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} collected`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="ink h-3.5 overflow-hidden rounded-full bg-white dark:bg-zinc-800"
      >
        <div
          className="h-full rounded-full bg-sage dark:bg-emerald-600"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

function ThisMonth({ data, month }: { data: DashboardData; month: string }) {
  const vacant = data.rooms.length - data.occupied;
  const overdueRooms = data.rooms.filter((r) => r.status === "overdue").length;
  return (
    <section aria-labelledby="month-heading" className={`${cardStyles} flex flex-col gap-5 p-5`}>
      <div>
        <h2 id="month-heading" className="text-lg text-zinc-700 dark:text-zinc-300">
          Still to collect
        </h2>
        <p className="mt-1 text-5xl font-extrabold tracking-tight tabular-nums">
          <span className="relative isolate">
            <Swatch />
            {formatPeso(data.totals.totalUnpaid)}
          </span>
        </p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {overdueRooms > 0 ? (
            <span className="font-semibold text-red-700 dark:text-red-400">
              {overdueRooms} room{overdueRooms === 1 ? " is" : "s are"} overdue.{" "}
            </span>
          ) : (
            "Nobody is overdue. "
          )}
          {data.occupied} of {data.rooms.length} rooms occupied
          {vacant > 0 ? `, ${vacant} vacant` : ""}.
        </p>
      </div>
      <div className="grid gap-4">
        <Progress
          label={`Rent, ${month}`}
          done={data.totals.rentCollected}
          total={data.totals.rentExpected}
          empty={
            data.nextRentBill
              ? `No ${month} rent bills yet. Next rent bill: ${
                  data.nextRentBill.date === data.today
                    ? "today"
                    : shortDate(data.nextRentBill.date)
                } (Room ${data.nextRentBill.room}).`
              : `No ${month} rent bills yet.`
          }
        />
        <Progress
          label={`Electricity, ${month}`}
          done={data.totals.electricityCollected}
          total={data.totals.electricityBilled}
          empty={`No ${month} electricity bills yet. They're made when you record a meter reading.`}
        />
      </div>
    </section>
  );
}

type Task = {
  key: string;
  tone: "warning" | "danger" | "info";
  tag: string;
  title: string;
  detail: string;
  href: string;
  action: string;
};

/** Everything that needs a person today, most urgent first, in one list. */
function NeedsAttention({ data }: { data: DashboardData }) {
  const tasks: Task[] = [
    ...data.paymentsToReview.map((p) => ({
      key: `review-${p.id}`,
      tone: "info" as const,
      tag: "To confirm",
      title: `Room ${p.room ?? "?"} · ${p.tenantName} sent ${formatPeso(p.amount)}`,
      detail: `${p.method === "gcash" ? "GCash" : p.method}${p.referenceNo ? ` ref. ${p.referenceNo}` : ""} · ${formatDate(p.paidOn)}`,
      href: "/admin/payments/review",
      action: "Review",
    })),
    ...data.readingsDue.map((r) => ({
      key: `reading-${r.tenancyId}`,
      tone: "warning" as const,
      tag: "Reading due",
      title: `Room ${r.room} · ${r.tenantName}`,
      detail: "Meter reading due today",
      href: `/admin/readings?room=${r.room}`,
      action: "Record",
    })),
    ...data.rooms
      .filter((r) => r.status === "overdue" && r.stay)
      .sort((a, b) => b.stay!.maxDaysOverdue - a.stay!.maxDaysOverdue)
      .map((r) => ({
        key: `overdue-${r.number}`,
        tone: "danger" as const,
        tag: `${r.stay!.maxDaysOverdue} day${r.stay!.maxDaysOverdue === 1 ? "" : "s"} late`,
        title: `Room ${r.number} · ${r.stay!.tenantName}`,
        detail: `Owes ${formatPeso(Math.max(r.stay!.balance, 0))}`,
        href: `/admin/payments?tenancy=${r.stay!.tenancyId}`,
        action: "Record payment",
      })),
  ];

  return (
    <section aria-labelledby="attention-heading" className={`${cardStyles} flex flex-col p-5`}>
      <h2 id="attention-heading" className="text-lg">
        Needs attention
        {tasks.length > 0 && (
          <span className="ml-2 align-middle text-sm font-semibold text-zinc-500">
            {tasks.length}
          </span>
        )}
      </h2>
      {tasks.length === 0 ? (
        <p className="mt-3 flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
          <Sparkle className="h-6 w-6" />
          All caught up. Nothing needs you today.
        </p>
      ) : (
        <ul className="mt-2 divide-y-[1.5px] divide-dashed divide-zinc-300 dark:divide-zinc-800">
          {tasks.map((t) => (
            <li key={t.key}>
              <Link
                href={t.href}
                className="-mx-2 flex min-h-tap items-center gap-3 rounded-control px-2 py-3 hover:bg-butter/40 dark:hover:bg-zinc-800/60"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold">{t.title}</span>
                    <Badge tone={t.tone}>{t.tag}</Badge>
                  </span>
                  <span className="block text-sm text-zinc-600 tabular-nums dark:text-zinc-400">
                    {t.detail}
                  </span>
                </span>
                <span className="hidden text-sm font-semibold text-emerald-700 sm:inline dark:text-emerald-300">
                  {t.action}
                </span>
                <Icon d={ICONS.arrow} className="h-5 w-5 shrink-0 text-zinc-500" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Dashboard() {
  const user = await requireUser("admin");
  const data = await getDashboard();
  const month = new Intl.DateTimeFormat("en-PH", { month: "long", timeZone: "UTC" }).format(
    new Date(`${data.today}T00:00:00Z`),
  );
  const jobLate =
    !data.lastJobRun || Boolean(data.lastJobRun.error) || data.lastJobRun.runDate < data.today;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl">
            {greeting()}, {firstName(user.displayName)}
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">{formatDate(data.today)}</p>
        </div>
        <QuickActions />
      </div>

      <InstallPrompt />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <ThisMonth data={data} month={month} />
        <NeedsAttention data={data} />
      </div>

      <RoomGrid rooms={data.rooms} />

      <p className={`text-xs ${jobLate ? "text-amber-800 dark:text-amber-400" : "text-zinc-500"}`}>
        {data.lastJobRun
          ? `Daily job (rent charges and reminders) last ran for ${formatDate(data.lastJobRun.runDate)}${
              data.lastJobRun.error ? ` and failed: ${data.lastJobRun.error}` : ""
            }.`
          : "The daily job (rent charges and reminders) hasn't run yet. It runs at 00:05 every day."}
      </p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading the dashboard">
      <div className="h-10 w-64 animate-pulse rounded-control bg-zinc-200/70 dark:bg-zinc-800" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="h-52 animate-pulse rounded-card bg-zinc-200/60 dark:bg-zinc-800" />
        <div className="h-52 animate-pulse rounded-card bg-zinc-200/60 dark:bg-zinc-800" />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
