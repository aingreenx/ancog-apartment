-- Push subscriptions only point at real browser push services (audit M4).
--
-- The server POSTs to a subscription's endpoint whenever its owner gets a notification,
-- and tenants insert their own subscriptions through the API, so without this a
-- signed-in user could make the server send requests to any URL.
--
-- Same rule as isPushServiceEndpoint() in src/lib/notifications/push-endpoint.ts:
-- https, then one of these hosts, then a path ("/" right after the host rules out
-- look-alike hosts, ports and credentials).
--   fcm.googleapis.com, *.push.services.mozilla.com, *.notify.windows.com,
--   web.push.apple.com, *.push.apple.com

-- Rows that would fail the check can't receive real pushes anyway; the browser
-- subscribes again the next time push is turned on.
delete from public.push_subscriptions
where endpoint !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com|web\.push\.apple\.com|([a-z0-9-]+\.)+push\.apple\.com)/';

alter table public.push_subscriptions
  add constraint push_subscriptions_endpoint_check check (
    length(endpoint) <= 2048
    and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com|web\.push\.apple\.com|([a-z0-9-]+\.)+push\.apple\.com)/'
  );
