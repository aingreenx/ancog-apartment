import "server-only";
import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import type { Database } from "@/lib/database.types";
import { DEFAULT_ADDRESS } from "@/lib/receipts/receipt-data";
import { formatMobile, mapEmbedUrl, messengerUrl } from "@/lib/settings/format";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

export interface PublicRoom {
  number: number;
  rent: number;
  vacant: boolean;
}

export interface PublicContact {
  address: string;
  phone: string | null;
  phoneDisplay: string | null;
  facebook: string | null;
  /** Messenger chat with the page, made from the Facebook link. */
  messenger: string | null;
  /** Exact map link from Settings, or a search for the address. */
  mapsUrl: string;
  /** Map shown on the page: the saved pin, or a search for the address. */
  mapEmbed: string;
}

// The public page runs as nobody (anon key, no cookies): it can only call the two
// public functions, which return rooms/rents/vacancy and the contact details.
function anonClient() {
  return createClient<Database>(supabaseUrl(), supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Rooms with rent and whether each is free right now. Null if the database is unreachable. */
export async function getPublicRooms(): Promise<PublicRoom[] | null> {
  await connection();
  const { data, error } = await anonClient().rpc("public_rooms");
  if (error || !data) return null;
  return data.map((r) => ({ number: r.room_number, rent: r.rent_centavos, vacant: r.vacant }));
}

export async function getPublicContact(): Promise<PublicContact> {
  await connection();
  const { data } = await anonClient().rpc("public_contact");
  const row = data?.[0];
  return {
    address: row?.address || DEFAULT_ADDRESS,
    phone: row?.phone ?? null,
    phoneDisplay: row?.phone ? formatMobile(row.phone) : null,
    facebook: row?.facebook_url ?? null,
    messenger: row?.facebook_url ? messengerUrl(row.facebook_url) : null,
    mapsUrl:
      row?.maps_url ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(row?.address || DEFAULT_ADDRESS)}`,
    mapEmbed: mapEmbedUrl(
      row?.map_lat != null && row?.map_lng != null
        ? { lat: row.map_lat, lng: row.map_lng }
        : row?.address || DEFAULT_ADDRESS,
    ),
  };
}

/** Rent tiers: each distinct rent with its room numbers, cheapest first. */
export function rentTiers(rooms: PublicRoom[]) {
  const tiers = new Map<number, PublicRoom[]>();
  for (const r of rooms) tiers.set(r.rent, [...(tiers.get(r.rent) ?? []), r]);
  return [...tiers.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rent, list]) => ({ rent, rooms: list, free: list.filter((r) => r.vacant).length }));
}

/** "3, 6–9": room numbers with runs collapsed. */
export function roomList(numbers: number[]): string {
  const sorted = [...numbers].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(j - i >= 2 ? `${sorted[i]}–${sorted[j]}` : sorted.slice(i, j + 1).join(", "));
    i = j;
  }
  return parts.join(", ");
}
