-- Push subscriptions only point at real browser push services (audit M4), even when a
-- signed-in user writes to the API directly. Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
truncate public.profiles, public.rooms, public.tenants, public.electricity_rates, public.audit_log cascade;
select plan(14);

insert into auth.users (id, email) values ('a0000000-0000-0000-0000-00000000000a', 'tenant-a@test.local');
insert into public.profiles (id, role, username, display_name, must_change_password) values
  ('a0000000-0000-0000-0000-00000000000a', 'tenant', 'room1-alpha-0001', 'Alpha', false);

-- As the tenant, through the API.
select set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;

create function pg_temp.subscribe(endpoint text) returns void language sql as $$
  insert into public.push_subscriptions (profile_id, endpoint, keys)
  values ('a0000000-0000-0000-0000-00000000000a', endpoint, '{"p256dh":"p","auth":"a"}');
$$;

select lives_ok($$select pg_temp.subscribe('https://fcm.googleapis.com/fcm/send/abc')$$, 'Chrome (FCM)');
select lives_ok($$select pg_temp.subscribe('https://updates.push.services.mozilla.com/wpush/v2/x')$$, 'Firefox');
select lives_ok($$select pg_temp.subscribe('https://wns2-sg2p.notify.windows.com/w/?token=x')$$, 'Windows');
select lives_ok($$select pg_temp.subscribe('https://web.push.apple.com/QGuQ')$$, 'Safari');
select lives_ok($$select pg_temp.subscribe('https://api.push.apple.com/3/device/x')$$, 'Apple (other host)');

select throws_ok($$select pg_temp.subscribe('https://example.com/push')$$, '23514', null, 'any other host');
select throws_ok($$select pg_temp.subscribe('http://fcm.googleapis.com/fcm/send/x')$$, '23514', null, 'plain http');
select throws_ok($$select pg_temp.subscribe('https://fcm.googleapis.com.evil.com/x')$$, '23514', null, 'look-alike host');
select throws_ok($$select pg_temp.subscribe('https://evilfcm.googleapis.com/x')$$, '23514', null, 'look-alike subdomain');
select throws_ok($$select pg_temp.subscribe('https://push.services.mozilla.com/x')$$, '23514', null, 'Mozilla without a subdomain');
select throws_ok($$select pg_temp.subscribe('https://fcm.googleapis.com:8443/x')$$, '23514', null, 'another port');
select throws_ok($$select pg_temp.subscribe('https://user@fcm.googleapis.com/x')$$, '23514', null, 'credentials in the URL');
select throws_ok($$select pg_temp.subscribe('https://169.254.169.254/latest/meta-data')$$, '23514', null, 'an internal address');

-- Changing an existing row's endpoint is checked too.
reset role;
select throws_ok($$update public.push_subscriptions set endpoint = 'https://example.com/x'$$,
  '23514', null, 'update to another host');

select * from finish();
rollback;
