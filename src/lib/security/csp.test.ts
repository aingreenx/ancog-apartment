import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "./csp";

const SUPABASE = "https://abcd.supabase.co";

function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...values] = d.split(/\s+/);
        return [name, values] as const;
      }),
  );
}

describe("contentSecurityPolicy", () => {
  const prod = directives(contentSecurityPolicy({ supabaseUrl: SUPABASE, dev: false }));

  it("only allows the app itself by default", () => {
    expect(prod.get("default-src")).toEqual(["'self'"]);
    expect(prod.get("object-src")).toEqual(["'none'"]);
    expect(prod.get("base-uri")).toEqual(["'self'"]);
    expect(prod.get("form-action")).toEqual(["'self'"]);
    expect(prod.get("frame-ancestors")).toEqual(["'none'"]);
  });

  it("has no unsafe-eval in production, but allows it in development", () => {
    expect(prod.get("script-src")).not.toContain("'unsafe-eval'");
    const dev = directives(contentSecurityPolicy({ supabaseUrl: SUPABASE, dev: true }));
    expect(dev.get("script-src")).toContain("'unsafe-eval'");
  });

  it("lets the browser talk to Supabase (API, realtime and signed file links)", () => {
    expect(prod.get("connect-src")).toEqual(["'self'", SUPABASE, "wss://abcd.supabase.co"]);
    expect(prod.get("img-src")).toContain(SUPABASE);
  });

  it("allows the Google Maps embed and the service worker", () => {
    expect(prod.get("frame-src")).toEqual(["https://maps.google.com", "https://www.google.com"]);
    expect(prod.get("worker-src")).toEqual(["'self'"]);
    expect(prod.get("manifest-src")).toEqual(["'self'"]);
  });

  it("uses ws:// for a local http Supabase", () => {
    const local = directives(
      contentSecurityPolicy({ supabaseUrl: "http://127.0.0.1:54321/", dev: false }),
    );
    expect(local.get("connect-src")).toEqual([
      "'self'",
      "http://127.0.0.1:54321",
      "ws://127.0.0.1:54321",
    ]);
  });

  it("still works without a Supabase URL (self only)", () => {
    const none = directives(contentSecurityPolicy({ supabaseUrl: undefined, dev: false }));
    expect(none.get("connect-src")).toEqual(["'self'"]);
  });
});
