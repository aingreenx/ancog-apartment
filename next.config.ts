import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";
import { contentSecurityPolicy } from "./src/lib/security/csp";

const csp = contentSecurityPolicy({
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  dev: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  // Basic hardening for production (#29). HTTPS/HSTS is the host's job.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Installable app (#27): the service worker is built from src/app/sw.ts and served at
// /serwist/sw.js by src/app/serwist/[path]/route.ts.
export default withSerwist(nextConfig);
