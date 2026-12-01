import { describe, expect, it } from "vitest";
import {
  duplicateSerials,
  formatMobile,
  isSettingsImagePath,
  normalizeMobile,
  normalizeSerial,
  optionalText,
  mapEmbedUrl,
  messengerUrl,
  parseMapCoords,
} from "./format";

describe("normalizeMobile", () => {
  it.each([
    ["09171234567", "09171234567"],
    ["0917 123 4567", "09171234567"],
    ["0917-123-4567", "09171234567"],
    ["+63 917 123 4567", "09171234567"],
    ["639171234567", "09171234567"],
  ])("%s → %s", (input, expected) => expect(normalizeMobile(input)).toBe(expected));

  it.each(["", "0917123456", "091712345678", "08171234567", "abc", "+1 917 123 4567"])(
    "rejects %s",
    (input) => expect(normalizeMobile(input)).toBeNull(),
  );
});

describe("formatMobile", () => {
  it("groups the digits", () => expect(formatMobile("09171234567")).toBe("0917 123 4567"));
  it("leaves anything else alone", () => expect(formatMobile("0900 000")).toBe("0900 000"));
});

describe("optionalText", () => {
  it("trims and collapses spaces", () =>
    expect(optionalText("  Prk. 6,   Salvacion ")).toBe("Prk. 6, Salvacion"));
  it("empty is null", () => {
    expect(optionalText("   ")).toBeNull();
    expect(optionalText(null)).toBeNull();
  });
});

describe("meter serials", () => {
  it("normalizes", () => {
    expect(normalizeSerial(" ab 12-34 ")).toBe("AB12-34");
    expect(normalizeSerial("")).toBeNull();
  });
  it("finds duplicates", () => {
    expect(duplicateSerials(["A1", null, "B2", "A1", null])).toEqual(["A1"]);
    expect(duplicateSerials(["A1", "B2"])).toEqual([]);
  });
});

describe("isSettingsImagePath", () => {
  const id = "123e4567-e89b-12d3-a456-426614174000";
  it("accepts the app's own paths", () => {
    expect(isSettingsImagePath("gcash-qr", `gcash-qr/${id}.jpg`)).toBe(true);
    expect(isSettingsImagePath("signature", `signature/${id}.png`)).toBe(true);
  });
  it("rejects anything else", () => {
    expect(isSettingsImagePath("signature", `signature/${id}.jpg`)).toBe(false);
    expect(isSettingsImagePath("gcash-qr", `signature/${id}.png`)).toBe(false);
    expect(isSettingsImagePath("gcash-qr", `gcash-qr/../${id}.png`)).toBe(false);
    expect(isSettingsImagePath("gcash-qr", `gcash-qr/x.png`)).toBe(false);
  });
});

describe("parseMapCoords", () => {
  it("prefers the exact pin over the map centre", () => {
    expect(
      parseMapCoords(
        "https://www.google.com/maps/place/Panabo+Apartment/@7.3179578,125.6927558,17.67z/data=!4m7!3m6!1s0x0:0x0!8m2!3d7.3179261!4d125.6942647!16s",
      ),
    ).toEqual({ lat: 7.3179261, lng: 125.6942647 });
  });
  it("falls back to the map centre", () => {
    expect(parseMapCoords("https://www.google.com/maps/@7.31,125.69,15z")).toEqual({
      lat: 7.31,
      lng: 125.69,
    });
  });
  it("rejects anything else", () => {
    expect(parseMapCoords("https://maps.app.goo.gl/abc")).toBeNull();
    expect(parseMapCoords("https://www.google.com/maps/@99,10,15z")).toBeNull();
  });
});

describe("mapEmbedUrl", () => {
  it("uses the pin, or searches for the address", () => {
    expect(mapEmbedUrl({ lat: 7.3179261, lng: 125.6942647 })).toBe(
      "https://maps.google.com/maps?q=7.3179261,125.6942647&z=17&output=embed",
    );
    expect(mapEmbedUrl("Prk. 6, Salvacion")).toBe(
      "https://maps.google.com/maps?q=Prk.%206%2C%20Salvacion&z=17&output=embed",
    );
  });
});

describe("messengerUrl", () => {
  it.each([
    ["https://www.facebook.com/profile.php?id=100063710081710", "https://m.me/100063710081710"],
    ["https://www.facebook.com/ancog.apartment", "https://m.me/ancog.apartment"],
    ["https://m.facebook.com/pages/Ancog-Apartment/12345", "https://m.me/12345"],
  ])("%s → %s", (input, expected) => expect(messengerUrl(input)).toBe(expected));

  it("rejects anything else", () => {
    expect(messengerUrl("https://evil.example/ancog")).toBeNull();
    expect(messengerUrl("https://www.facebook.com/profile.php")).toBeNull();
    expect(messengerUrl("not a link")).toBeNull();
  });
});
