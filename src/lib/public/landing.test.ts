import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const { rentTiers, roomList } = await import("./landing");

describe("roomList", () => {
  it("collapses runs of three or more", () => {
    expect(roomList([3, 6, 7, 8, 9])).toBe("3, 6–9");
    expect(roomList([1, 2, 4, 5, 10, 11, 12, 13])).toBe("1, 2, 4, 5, 10–13");
    expect(roomList([5])).toBe("5");
  });
});

describe("rentTiers", () => {
  it("groups rooms by rent, cheapest first, counting free rooms", () => {
    const tiers = rentTiers([
      { number: 1, rent: 350000, vacant: true },
      { number: 3, rent: 250000, vacant: false },
      { number: 2, rent: 350000, vacant: false },
      { number: 6, rent: 250000, vacant: true },
    ]);
    expect(tiers.map((t) => [t.rent, t.rooms.map((r) => r.number), t.free])).toEqual([
      [250000, [3, 6], 1],
      [350000, [1, 2], 1],
    ]);
  });
});
