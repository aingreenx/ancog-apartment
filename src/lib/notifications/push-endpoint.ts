// Push subscriptions (audit M4): the server POSTs to a subscription's endpoint whenever
// its owner gets a notification, so only real browser push services are accepted.
// Otherwise a signed-in user could make the server send requests to any URL.
//
// Keep in sync with the push_subscriptions_endpoint_check constraint
// (supabase/migrations/20261201140000_push_endpoint_check.sql).
//
//   Chrome, Edge (Chromium), Android  fcm.googleapis.com
//   Firefox                           *.push.services.mozilla.com
//   Edge (legacy), Windows            *.notify.windows.com
//   Safari, iOS                       web.push.apple.com, *.push.apple.com
const PUSH_ENDPOINT =
  /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com|web\.push\.apple\.com|([a-z0-9-]+\.)+push\.apple\.com)\//;

export function isPushServiceEndpoint(endpoint: string): boolean {
  return typeof endpoint === "string" && endpoint.length <= 2048 && PUSH_ENDPOINT.test(endpoint);
}
