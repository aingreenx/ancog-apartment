import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Known-vulnerable dependency versions must not come back through the lockfile.
const lockPath = fileURLToPath(new URL("../../package-lock.json", import.meta.url));
const lock = JSON.parse(readFileSync(lockPath, "utf8")) as {
  packages: Record<string, { version?: string }>;
};

function installed(name: string): string[] {
  return Object.entries(lock.packages)
    .filter(([path]) => path === `node_modules/${name}` || path.endsWith(`/node_modules/${name}`))
    .map(([, pkg]) => pkg.version!)
    .filter(Boolean);
}

const toNumbers = (v: string) => v.split(/[.-]/).slice(0, 3).map(Number);
function between(v: string, low: string, high: string): boolean {
  const cmp = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  return cmp(toNumbers(v), toNumbers(low)) >= 0 && cmp(toNumbers(v), toNumbers(high)) <= 0;
}

describe("package-lock.json", () => {
  it("has no glob affected by GHSA-qxr8-q827-836c (13.0.5 to 14.0.5)", () => {
    const versions = installed("glob");
    expect(versions.length).toBeGreaterThan(0);
    for (const v of versions) expect(between(v, "13.0.5", "14.0.5"), `glob ${v}`).toBe(false);
  });
});
