import { describe, expect, it } from "vitest";
import { firstName, greeting } from "./greeting";

describe("greeting (Manila time, UTC+8)", () => {
  it.each([
    ["2026-12-01T00:30:00Z", "Good morning"], // 08:30
    ["2026-12-01T05:00:00Z", "Good afternoon"], // 13:00
    ["2026-12-01T11:00:00Z", "Good evening"], // 19:00
    ["2026-12-01T18:00:00Z", "Good evening"], // 02:00
    ["2026-12-01T21:30:00Z", "Good morning"], // 05:30
  ])("%s → %s", (iso, expected) => expect(greeting(new Date(iso))).toBe(expected));

  it("first name", () => expect(firstName("  Admin One ")).toBe("Admin"));
});
