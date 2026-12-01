"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { RoomCard } from "@/lib/admin/dashboard";
import { ROOM_STATUS_LABEL, type RoomStatus } from "@/lib/admin/room-status";
import { formatPeso } from "@/lib/money";
import { inputStyles } from "@/components/ui/input";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";

const FILTERS: ("all" | RoomStatus)[] = ["all", "paid", "partial", "overdue", "vacant"];

const TONE: Record<RoomStatus, BadgeTone> = {
  paid: "success",
  partial: "warning",
  overdue: "danger",
  vacant: "neutral",
};

export function RoomGrid({ rooms }: { rooms: RoomCard[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rooms.length };
    for (const r of rooms) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [rooms]);

  const shown = rooms.filter((r) => {
    if (filter !== "all" && r.status !== filter) return false;
    const q = query
      .trim()
      .toLowerCase()
      .replace(/^room\s*/, "");
    if (!q) return true;
    return String(r.number) === q || (r.stay?.tenantName.toLowerCase().includes(q) ?? false);
  });

  return (
    <section aria-labelledby="rooms-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="rooms-heading" className="text-lg font-semibold">
          Rooms
        </h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search room or name"
          aria-label="Search room or name"
          className={`${inputStyles} sm:w-64`}
        />
      </div>

      <div
        role="group"
        aria-label="Filter rooms"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`min-h-9 shrink-0 rounded-full border px-3 py-1 text-sm ${
              filter === f
                ? "border-brand bg-brand text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950"
                : "border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            {f === "all" ? "All" : ROOM_STATUS_LABEL[f]} ({counts[f] ?? 0})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-zinc-500">No rooms match.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-start lg:grid-cols-3">
          {shown.map((room) => (
            <li
              key={room.number}
              className={`flex flex-col gap-3 rounded-card p-4 ${
                room.stay
                  ? "border border-zinc-200/70 bg-white shadow-card dark:border-zinc-800 dark:bg-zinc-900"
                  : "border border-dashed border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-lg leading-tight">Room {room.number}</h3>
                  {room.stay ? (
                    <Link
                      href={`/admin/tenants/${room.stay.tenancyId}`}
                      className="-my-1 inline-block py-1 font-semibold text-zinc-700 underline-offset-4 hover:underline dark:text-zinc-300"
                    >
                      {room.stay.tenantName}
                    </Link>
                  ) : (
                    <p className="text-zinc-600 dark:text-zinc-400">
                      Vacant · {formatPeso(room.baseRent)}/month
                    </p>
                  )}
                </div>
                <Badge tone={TONE[room.status]}>{ROOM_STATUS_LABEL[room.status]}</Badge>
              </div>

              {room.stay && (
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {room.stay.balance < 0 ? "Credit" : "Owes"}
                    </p>
                    <p
                      className={`text-2xl font-extrabold tabular-nums ${
                        room.stay.maxDaysOverdue > 0 ? "text-red-700 dark:text-red-400" : ""
                      }`}
                    >
                      {formatPeso(Math.abs(room.stay.balance))}
                    </p>
                  </div>
                  <p className="text-right text-sm text-zinc-600 tabular-nums dark:text-zinc-400">
                    {formatPeso(room.stay.monthlyRent)}/month
                    {room.stay.maxDaysOverdue > 0 && (
                      <span className="block font-semibold text-red-700 dark:text-red-400">
                        {room.stay.maxDaysOverdue} day{room.stay.maxDaysOverdue === 1 ? "" : "s"}{" "}
                        late
                      </span>
                    )}
                  </p>
                </div>
              )}

              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                {room.stay ? (
                  <>
                    <Link
                      href={`/admin/payments?tenancy=${room.stay.tenancyId}`}
                      className={buttonStyles({ variant: "secondary", size: "sm" })}
                    >
                      Record payment
                    </Link>
                    <Link
                      href={`/admin/readings?room=${room.number}`}
                      className={buttonStyles({ variant: "ghost", size: "sm" })}
                    >
                      Record reading
                    </Link>
                  </>
                ) : (
                  <Link
                    href={`/admin/move-in?room=${room.number}`}
                    className={buttonStyles({ variant: "secondary", size: "sm" })}
                  >
                    Move in a tenant
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
