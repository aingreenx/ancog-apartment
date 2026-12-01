import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoBanner } from "@/components/demo-banner";
import { DEMO_BANNER_TEXT, demoRobotsMeta, isDemoMode, robotsTxt } from "./demo";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isDemoMode", () => {
  it('is on only for NEXT_PUBLIC_DEMO_MODE="true"', () => {
    expect(isDemoMode("true")).toBe(true);
    for (const v of [undefined, "", "false", "1", "TRUE"]) expect(isDemoMode(v)).toBe(false);
  });

  it("reads NEXT_PUBLIC_DEMO_MODE", () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    expect(isDemoMode()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    expect(isDemoMode()).toBe(false);
  });
});

describe("demo banner", () => {
  it("shows the notice in demo mode", () => {
    const html = renderToStaticMarkup(createElement(DemoBanner, { demo: true }));
    expect(html).toContain(DEMO_BANNER_TEXT);
    expect(DEMO_BANNER_TEXT).toBe("Demo – sample data only. Nothing here is real.");
  });

  it("renders nothing otherwise", () => {
    expect(renderToStaticMarkup(createElement(DemoBanner, { demo: false }))).toBe("");
  });
});

describe("search engines", () => {
  it("noindex, nofollow on every page in demo mode only", () => {
    expect(demoRobotsMeta(true)).toEqual({ index: false, follow: false });
    expect(demoRobotsMeta(false)).toBeUndefined();
  });

  it("robots.txt disallows everything in demo mode", () => {
    expect(robotsTxt(true)).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    expect(robotsTxt(false)).toEqual({ rules: { userAgent: "*", allow: "/" } });
  });
});
