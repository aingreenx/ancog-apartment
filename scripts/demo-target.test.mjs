import { describe, expect, it } from "vitest";
import { checkDemoTarget, projectRef } from "./demo-target.mjs";

const DEMO = "demoaaaaaaaaaaaaaaaa";
const PROD = "prodbbbbbbbbbbbbbbbb";
const demo = {
  url: `https://${DEMO}.supabase.co`,
  dbUrl: `postgresql://postgres.${DEMO}:secret@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`,
  demoRef: DEMO,
  productionUrl: `https://${PROD}.supabase.co`,
  local: false,
};

describe("projectRef", () => {
  it("reads the ref from a hosted Supabase URL only", () => {
    expect(projectRef(`https://${DEMO}.supabase.co`)).toBe(DEMO);
    expect(projectRef(`https://${DEMO}.supabase.co/`)).toBe(DEMO);
    expect(projectRef(`http://${DEMO}.supabase.co`)).toBeNull();
    expect(projectRef(`https://${DEMO}.supabase.co.evil.com`)).toBeNull();
    expect(projectRef("http://127.0.0.1:54321")).toBeNull();
    expect(projectRef("nonsense")).toBeNull();
  });
});

describe("checkDemoTarget", () => {
  it("accepts the demo project", () => {
    expect(checkDemoTarget(demo)).toEqual({ ok: true, local: false, ref: DEMO });
  });

  it("refuses without DEMO_PROJECT_REF", () => {
    expect(checkDemoTarget({ ...demo, demoRef: undefined }).ok).toBe(false);
    expect(checkDemoTarget({ ...demo, demoRef: "short" }).ok).toBe(false);
  });

  it("refuses the production project", () => {
    const prod = {
      ...demo,
      url: `https://${PROD}.supabase.co`,
      dbUrl: demo.dbUrl.replace(DEMO, PROD),
    };
    expect(checkDemoTarget(prod).ok).toBe(false);
    // Even if DEMO_PROJECT_REF was set to the production ref by mistake.
    const mistaken = checkDemoTarget({ ...prod, demoRef: PROD });
    expect(mistaken).toMatchObject({ ok: false });
    expect(mistaken.error).toContain("production");
  });

  it("refuses an API URL and database URL for different projects", () => {
    expect(checkDemoTarget({ ...demo, dbUrl: demo.dbUrl.replace(DEMO, PROD) }).ok).toBe(false);
    expect(checkDemoTarget({ ...demo, dbUrl: undefined }).ok).toBe(false);
  });

  it("refuses non-Supabase URLs", () => {
    expect(checkDemoTarget({ ...demo, url: `https://${DEMO}.supabase.co.evil.com` }).ok).toBe(
      false,
    );
    expect(checkDemoTarget({ ...demo, url: undefined }).ok).toBe(false);
  });

  it("--local only works with the local stack", () => {
    const local = { url: "http://127.0.0.1:54321", local: true };
    expect(checkDemoTarget(local)).toEqual({ ok: true, local: true, ref: null });
    expect(checkDemoTarget({ ...local, url: "http://localhost:54321" }).ok).toBe(true);
    expect(checkDemoTarget({ ...demo, local: true }).ok).toBe(false);
    expect(checkDemoTarget({ ...local, url: "https://127.0.0.1.nip.io" }).ok).toBe(false);
  });
});
