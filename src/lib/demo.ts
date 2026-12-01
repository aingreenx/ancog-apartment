import type { Metadata, MetadataRoute } from "next";

// Public demo (docs/demo.md): NEXT_PUBLIC_DEMO_MODE=true on the demo deployment only.
// It shows a banner on every page and keeps search engines out. It's read at build time,
// so change it in the host's settings and redeploy.

export const DEMO_BANNER_TEXT = "Demo – sample data only. Nothing here is real.";

// Referenced literally so Next.js can inline it.
export function isDemoMode(value: string | undefined = process.env.NEXT_PUBLIC_DEMO_MODE) {
  return value === "true";
}

/** <meta name="robots" content="noindex, nofollow"> on every page in demo mode. */
export function demoRobotsMeta(demo = isDemoMode()): Metadata["robots"] {
  return demo ? { index: false, follow: false } : undefined;
}

/** /robots.txt: disallow everything in demo mode; otherwise allow (as with no file). */
export function robotsTxt(demo = isDemoMode()): MetadataRoute.Robots {
  return { rules: demo ? { userAgent: "*", disallow: "/" } : { userAgent: "*", allow: "/" } };
}
