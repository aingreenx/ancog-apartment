import { beforeEach, describe, expect, it, vi } from "vitest";

// The server action, with the session and Supabase replaced by fakes.
const calls: string[] = [];
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/auth/dal", () => ({
  getSessionUser: async () => ({ id: "u1", role: "tenant" }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      delete: () => ({ eq: async () => (calls.push("delete"), { error: null }) }),
      insert: async () => (calls.push("insert"), { error: null }),
    }),
  }),
}));

const { isPushServiceEndpoint } = await import("./push-endpoint");
const { savePushSubscription } = await import("./actions");

const ALLOWED = [
  "https://fcm.googleapis.com/fcm/send/abc:APA91b",
  "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
  "https://wns2-sg2p.notify.windows.com/w/?token=BQYAAA",
  "https://web.push.apple.com/QGuQyavXutnMH",
  "https://api.push.apple.com/3/device/abc",
];

const REFUSED = [
  "http://fcm.googleapis.com/fcm/send/abc", // not https
  "https://example.com/push", // not a push service
  "https://fcm.googleapis.com.evil.com/x", // look-alike host
  "https://evilfcm.googleapis.com/x",
  "https://push.services.mozilla.com/x", // needs a subdomain
  "https://notify.windows.com/x",
  "https://evil-notify.windows.com/x",
  "https://fcm.googleapis.com:8443/x", // other port
  "https://user@fcm.googleapis.com/x", // credentials
  "https://169.254.169.254/latest/meta-data",
  "https://localhost/x",
  "https://fcm.googleapis.com", // no path
  "not a url",
  "",
];

describe("isPushServiceEndpoint", () => {
  it.each(ALLOWED)("accepts %s", (url) => {
    expect(isPushServiceEndpoint(url)).toBe(true);
  });
  it.each(REFUSED)("refuses %s", (url) => {
    expect(isPushServiceEndpoint(url)).toBe(false);
  });
});

describe("savePushSubscription", () => {
  const keys = { p256dh: "p", auth: "a" };
  beforeEach(() => {
    calls.length = 0;
  });

  it("saves a subscription on a known push service", async () => {
    expect(await savePushSubscription({ endpoint: ALLOWED[0], keys })).toEqual({ ok: true });
    expect(calls).toEqual(["delete", "insert"]);
  });

  it("refuses any other https URL without touching the database", async () => {
    for (const endpoint of ["https://example.com/push", "https://169.254.169.254/x"]) {
      expect(await savePushSubscription({ endpoint, keys })).toEqual({ ok: false });
    }
    expect(calls).toEqual([]);
  });
});
