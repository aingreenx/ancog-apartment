// Content-Security-Policy for every response (set in next.config.ts).
//
// Static, without nonces (Next.js "Content Security Policy" guide, "Without Nonces"), so
// pages can still be prerendered. Inline scripts stay allowed because Next.js injects
// them; what the policy adds is that injected script can't load code or send data to
// any other site.
//
// - connect-src: the Supabase API (uploads, auth) and its realtime websocket.
// - img-src:     signed links to private Supabase files, data: and blob: previews.
// - frame-src:   the Google Maps embed on the landing page (maps.google.com redirects
//                to www.google.com/maps).
// - worker-src:  the service worker (/serwist/sw.js). Push messages come from the
//                browser's push service, which CSP doesn't govern.
// - No 'unsafe-eval' in production; React needs it in development only.

export function contentSecurityPolicy({
  supabaseUrl,
  dev,
}: {
  supabaseUrl: string | undefined;
  dev: boolean;
}): string {
  const supabase = supabaseUrl ? new URL(supabaseUrl) : null;
  const supabaseOrigin = supabase ? supabase.origin : null;
  const supabaseSocket = supabase
    ? `${supabase.protocol === "https:" ? "wss:" : "ws:"}//${supabase.host}`
    : null;

  const directives: Record<string, (string | null)[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", dev ? "'unsafe-eval'" : null],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", supabaseOrigin],
    "font-src": ["'self'"],
    "connect-src": ["'self'", supabaseOrigin, supabaseSocket],
    "frame-src": ["https://maps.google.com", "https://www.google.com"],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, values]) => [name, ...values.filter(Boolean)].join(" "))
    .join("; ");
}
