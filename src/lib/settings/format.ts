// Settings input checks. Pure functions (tested).

/**
 * A Philippine mobile number as 11 digits ("09171234567"), or null if it isn't one.
 * Accepts spaces, dashes and the +63 / 63 prefix.
 */
export function normalizeMobile(input: string): string | null {
  let digits = input.replace(/[\s()-]/g, "");
  if (digits.startsWith("+63")) digits = `0${digits.slice(3)}`;
  else if (/^63\d{10}$/.test(digits)) digits = `0${digits.slice(2)}`;
  return /^09\d{9}$/.test(digits) ? digits : null;
}

/** "09171234567" → "0917 123 4567". Anything else is returned as is. */
export function formatMobile(number: string): string {
  return /^09\d{9}$/.test(number)
    ? `${number.slice(0, 4)} ${number.slice(4, 7)} ${number.slice(7)}`
    : number;
}

/** Trimmed text, or null when empty. */
export function optionalText(value: FormDataEntryValue | null): string | null {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return text === "" ? null : text;
}

/** Meter serials: trimmed, upper-case, inner spaces removed. Null when empty. */
export function normalizeSerial(value: FormDataEntryValue | null): string | null {
  const serial = String(value ?? "")
    .replace(/\s+/g, "")
    .toUpperCase();
  return serial === "" ? null : serial;
}

/** Serials used by more than one room (after normalizing), e.g. ["AB123"]. */
export function duplicateSerials(serials: (string | null)[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const s of serials) {
    if (!s) continue;
    if (seen.has(s)) dupes.add(s);
    seen.add(s);
  }
  return [...dupes];
}

export const SETTINGS_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const SETTINGS_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/** Paths the admin's browser may upload to: `gcash-qr/<uuid>.<ext>` or `signature/<uuid>.png`. */
export function isSettingsImagePath(kind: "gcash-qr" | "signature", path: string): boolean {
  const ext = kind === "signature" ? "png" : "(png|jpg|jpeg|webp)";
  return new RegExp(`^${kind}/[0-9a-f-]{36}\.${ext}$`).test(path);
}

/**
 * The pin's coordinates from a full Google Maps address, e.g. ".../place/...!3d7.3179!4d125.6942..."
 * (the exact pin) or ".../@7.3179,125.6927,17z" (the map centre). Null if neither is there.
 */
export function parseMapCoords(url: string): { lat: number; lng: number } | null {
  const pin = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  const centre = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  const m = pin ?? centre;
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }
  return { lat, lng };
}

/** Google Maps page that can be shown inside the page (no API key needed). */
export function mapEmbedUrl(place: { lat: number; lng: number } | string): string {
  const q = typeof place === "string" ? encodeURIComponent(place) : `${place.lat},${place.lng}`;
  return `https://maps.google.com/maps?q=${q}&z=17&output=embed`;
}

/**
 * Messenger chat link for a Facebook page link:
 * facebook.com/profile.php?id=123 → m.me/123, facebook.com/ancogapt → m.me/ancogapt.
 */
export function messengerUrl(facebookUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(facebookUrl);
  } catch {
    return null;
  }
  if (!/^(www\.|m\.)?(facebook|fb)\.com$/.test(url.hostname)) return null;
  const parts = url.pathname.split("/").filter(Boolean);
  const id =
    parts[0] === "profile.php"
      ? url.searchParams.get("id")
      : parts[0] === "pages"
        ? parts.at(-1)
        : parts[0];
  return id && /^[A-Za-z0-9.]+$/.test(id) ? `https://m.me/${id}` : null;
}
