-- Security audit (docs/audit-report.md): tenant A against tenant B's data on every table,
-- storage bucket and privileged function; what anon can see; double confirms and voids.
begin;
create extension if not exists pgtap with schema extensions;
truncate public.profiles, public.rooms, public.tenants, public.electricity_rates, public.audit_log cascade;
select plan(57);

-- ---------------------------------------------------------------------------------------
-- Fixture: admin, tenant A (room 1) and tenant B (room 2) with money, notifications,
-- push subscriptions, occupants and files.
-- ---------------------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('a0000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('a0000000-0000-0000-0000-00000000000b', 'b@test.local');
insert into public.profiles (id, role, username, display_name, must_change_password) values
  ('a0000000-0000-0000-0000-000000000001', 'admin', 'admin', 'Admin', false),
  ('a0000000-0000-0000-0000-00000000000a', 'tenant', 'room1-a-0001', 'A', false),
  ('a0000000-0000-0000-0000-00000000000b', 'tenant', 'room2-b-0002', 'B', false);
insert into public.rooms (id, number, base_rent_centavos) values
  ('b0000000-0000-0000-0000-000000000001', 1, 350000),
  ('b0000000-0000-0000-0000-000000000002', 2, 350000);
insert into public.tenants (id, first_name, last_name, phone_1, profile_id) values
  ('c0000000-0000-0000-0000-00000000000a', 'A', 'Test', '0900', 'a0000000-0000-0000-0000-00000000000a'),
  ('c0000000-0000-0000-0000-00000000000b', 'B', 'Test', '0900', 'a0000000-0000-0000-0000-00000000000b');
insert into public.tenancies (id, room_id, tenant_id, start_date, due_day, monthly_rent_centavos, starting_kwh) values
  ('d0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-00000000000a', '2026-01-05', 5, 350000, 0),
  ('d0000000-0000-0000-0000-00000000000b', 'b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-00000000000b', '2026-01-10', 10, 350000, 0);
insert into public.charges (id, tenancy_id, type, description, period_start, due_date, amount_centavos) values
  ('e0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000a', 'rent', 'Rent', '2026-02-05', '2026-02-05', 350000),
  ('e0000000-0000-0000-0000-00000000000b', 'd0000000-0000-0000-0000-00000000000b', 'rent', 'Rent', '2026-02-10', '2026-02-10', 350000);
insert into public.charges (id, tenancy_id, type, description, due_date, amount_centavos) values
  ('e0000000-0000-0000-0000-0000000000bb', 'd0000000-0000-0000-0000-00000000000b', 'custom', 'Key', '2026-02-11', 15000);
insert into public.tenancy_occupants (tenancy_id, name) values ('d0000000-0000-0000-0000-00000000000b', 'B partner');
insert into public.notifications (profile_id, type, title) values ('a0000000-0000-0000-0000-00000000000b', 'test', 'For B');
insert into public.push_subscriptions (id, profile_id, endpoint, keys)
values ('f1000000-0000-0000-0000-00000000000b', 'a0000000-0000-0000-0000-00000000000b',
        'https://fcm.googleapis.com/fcm/send/b', '{"p256dh":"x","auth":"y"}');
insert into storage.objects (bucket_id, name) values
  ('meter-photos', 'd0000000-0000-0000-0000-00000000000b/feb.jpg'),
  ('payment-proofs', 'd0000000-0000-0000-0000-00000000000b/gcash.jpg'),
  ('receipts', 'd0000000-0000-0000-0000-00000000000b/1.pdf');

create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

-- The admin records a cash payment for B (allocated, with a receipt), and B submits a
-- GCash payment that waits for review.
select pg_temp.login('a0000000-0000-0000-0000-000000000001');
select public.record_payment(
  'd0000000-0000-0000-0000-00000000000b', '2026-02-10', 100000, 'cash', null, null, null,
  '[{"charge_id": "e0000000-0000-0000-0000-00000000000b", "amount_centavos": 100000}]'::jsonb
) as b_cash \gset
reset role;
select pg_temp.login('a0000000-0000-0000-0000-00000000000b');
insert into public.payments (id, tenancy_id, paid_on, amount_centavos, method, reference_no, status, submitted_by)
values ('f0000000-0000-0000-0000-00000000000b', 'd0000000-0000-0000-0000-00000000000b', '2026-02-12', 15000,
        'gcash', 'B-REF', 'pending_review', 'a0000000-0000-0000-0000-00000000000b');
reset role;

-- ---------------------------------------------------------------------------------------
-- Tenant A reads: nothing of B's, anywhere.
-- ---------------------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.tenants where id = 'c0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s tenant row');
select is((select count(*)::int from public.profiles where id = 'a0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s profile');
select is((select count(*)::int from public.tenancies where id = 'd0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s stay');
select is((select count(*)::int from public.rooms where number = 2), 0, 'A cannot read B''s room');
select is((select count(*)::int from public.charges where tenancy_id = 'd0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s charges');
select is((select count(*)::int from public.charge_balances where tenancy_id = 'd0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s charge balances (view)');
select is((select count(*)::int from public.tenancy_balances where tenancy_id = 'd0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s balance (view)');
select is((select count(*)::int from public.payments where tenancy_id = 'd0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s payments');
select is((select count(*)::int from public.payment_allocations where payment_id = :'b_cash'), 0, 'A cannot read B''s allocations');
select is((select count(*)::int from public.receipts where payment_id = :'b_cash'), 0, 'A cannot read B''s receipt');
select is((select count(*)::int from public.notifications where profile_id = 'a0000000-0000-0000-0000-00000000000b'), 0, 'A cannot read B''s notifications');
select is((select count(*)::int from public.push_subscriptions), 0, 'A cannot read B''s push subscriptions');
select is((select count(*)::int from public.tenancy_occupants), 0, 'A cannot read B''s occupants');
select is((select count(*)::int from public.audit_log), 0, 'A cannot read the audit log');
select is((select count(*)::int from public.job_runs), 0, 'A cannot read the job runs');
select is((select count(*)::int from storage.objects where name like 'd0000000-0000-0000-0000-00000000000b/%'), 0, 'A cannot see any of B''s files (meter photos, proofs, receipts)');

-- ---------------------------------------------------------------------------------------
-- Tenant A writes: only a pending GCash/bank payment for their own stay.
-- ---------------------------------------------------------------------------------------
select throws_ok($$
  insert into public.payments (tenancy_id, paid_on, amount_centavos, method, reference_no, status, submitted_by)
  values ('d0000000-0000-0000-0000-00000000000b', '2026-02-12', 100, 'gcash', 'X', 'pending_review', 'a0000000-0000-0000-0000-00000000000a')
$$, '42501', null, 'A cannot submit a payment for B''s stay');
select throws_ok($$
  insert into public.payments (tenancy_id, paid_on, amount_centavos, method, reference_no, status, submitted_by, for_charge_id)
  values ('d0000000-0000-0000-0000-00000000000a', '2026-02-12', 100, 'gcash', 'X', 'pending_review', 'a0000000-0000-0000-0000-00000000000a', 'e0000000-0000-0000-0000-00000000000b')
$$, '42501', null, 'A cannot point a payment at B''s bill');
select throws_ok($$
  insert into public.payments (tenancy_id, paid_on, amount_centavos, method, status, submitted_by)
  values ('d0000000-0000-0000-0000-00000000000a', '2026-02-12', 100, 'cash', 'confirmed', 'a0000000-0000-0000-0000-00000000000a')
$$, '42501', null, 'A cannot insert a confirmed payment');
select throws_ok($$
  insert into public.payments (tenancy_id, paid_on, amount_centavos, method, reference_no, status, submitted_by, reviewed_by)
  values ('d0000000-0000-0000-0000-00000000000a', '2026-02-12', 100, 'gcash', 'X', 'pending_review', 'a0000000-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-00000000000a')
$$, '42501', null, 'A cannot set reviewed_by');
select lives_ok($$
  insert into public.payments (id, tenancy_id, paid_on, amount_centavos, method, reference_no, status, submitted_by)
  values ('f0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000a', '2026-02-12', 100, 'gcash', 'A-REF', 'pending_review', 'a0000000-0000-0000-0000-00000000000a')
$$, 'A can submit a pending GCash payment for their own stay');
update public.payments set status = 'confirmed', amount_centavos = 999999 where id = 'f0000000-0000-0000-0000-00000000000a';
delete from public.payments where id = 'f0000000-0000-0000-0000-00000000000a';
update public.charges set amount_centavos = 1 where id = 'e0000000-0000-0000-0000-00000000000a';
delete from public.push_subscriptions where id = 'f1000000-0000-0000-0000-00000000000b';
select throws_ok($$ update public.notifications set title = 'hacked' where profile_id = 'a0000000-0000-0000-0000-00000000000b' $$,
  '42501', null, 'A cannot change any notification text (only read_at)');
select throws_ok($$
  insert into public.payment_allocations (payment_id, charge_id, amount_centavos)
  values ('f0000000-0000-0000-0000-00000000000a', 'e0000000-0000-0000-0000-00000000000a', 100)
$$, '42501', null, 'A cannot add allocations');
select throws_ok($$
  insert into public.charges (tenancy_id, type, description, due_date, amount_centavos)
  values ('d0000000-0000-0000-0000-00000000000a', 'custom', 'X', '2026-02-01', 100)
$$, '42501', null, 'A cannot add charges');
select throws_ok($$ insert into public.electricity_rates (effective_date, rate_centavos_per_kwh) values ('2026-02-01', 1) $$,
  '42501', null, 'A cannot add rates');
select throws_ok($$
  insert into public.meter_readings (tenancy_id, reading_date, reading_kwh)
  values ('d0000000-0000-0000-0000-00000000000a', '2026-02-05', 10)
$$, '42501', null, 'A cannot add readings');
select throws_ok($$
  insert into public.notifications (profile_id, type, title) values ('a0000000-0000-0000-0000-00000000000b', 'x', 'spam')
$$, '42501', null, 'A cannot create notifications for B');
select throws_ok($$
  insert into public.push_subscriptions (profile_id, endpoint, keys)
  values ('a0000000-0000-0000-0000-00000000000b', 'https://fcm.googleapis.com/fcm/send/evil', '{}')
$$, '42501', null, 'A cannot subscribe B''s account to pushes');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('payment-proofs', 'd0000000-0000-0000-0000-00000000000b/x.jpg') $$,
  '42501', null, 'A cannot upload into B''s folder');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('meter-photos', 'd0000000-0000-0000-0000-00000000000a/x.jpg') $$,
  '42501', null, 'A cannot upload meter photos, even to their own folder');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('receipts', 'd0000000-0000-0000-0000-00000000000a/x.pdf') $$,
  '42501', null, 'A cannot upload receipts');

-- Privileged functions refuse a tenant.
select throws_ok($$ select public.confirm_payment('f0000000-0000-0000-0000-00000000000a', '[]') $$, '42501', null, 'A cannot confirm a payment');
select throws_ok($$ select public.reject_payment('f0000000-0000-0000-0000-00000000000b', 'no') $$, '42501', null, 'A cannot reject a payment');
select throws_ok(format($$ select public.void_payment(%L, 'no') $$, :'b_cash'), '42501', null, 'A cannot void a payment');
select throws_ok($$
  select public.record_payment('d0000000-0000-0000-0000-00000000000a', '2026-02-12', 100, 'cash', null, null, null, '[]')
$$, '42501', null, 'A cannot record a payment');
select throws_ok($$ select public.move_out('d0000000-0000-0000-0000-00000000000a', '2026-03-01', null, '[]', null) $$, '42501', null, 'A cannot move out');
select throws_ok($$ select public.run_daily_billing('2027-01-05') $$, '42501', null, 'A cannot run the daily billing job');
select throws_ok($$ select public.notify_overdue_summary('2027-01-05') $$, '42501', null, 'A cannot send the overdue summary');
reset role;

-- None of A's attempted updates or deletes took effect.
select is((select status::text || '/' || amount_centavos from public.payments where id = 'f0000000-0000-0000-0000-00000000000a'),
  'pending_review/100', 'A''s payment: status and amount unchanged, not deleted');
select is((select amount_centavos from public.charges where id = 'e0000000-0000-0000-0000-00000000000a'), 350000::bigint, 'A cannot change a charge amount');
select is((select title from public.notifications where profile_id = 'a0000000-0000-0000-0000-00000000000b'), 'For B', 'A cannot change B''s notification');
select is((select count(*)::int from public.push_subscriptions), 1, 'A cannot delete B''s push subscription');

-- ---------------------------------------------------------------------------------------
-- Anonymous visitors: nothing but the public room list and contact details.
-- ---------------------------------------------------------------------------------------
set local role anon;
select is((select count(*)::int from public.tenants) + (select count(*)::int from public.charges)
  + (select count(*)::int from public.payments) + (select count(*)::int from public.tenancy_balances), 0,
  'anon reads no tenants, charges, payments or balances');
select is(pg_get_function_result('public.public_rooms()'::regprocedure),
  'TABLE(room_number smallint, rent_centavos bigint, vacant boolean)', 'public_rooms returns only room number, rent and free/taken');
select is(pg_get_function_result('public.public_contact()'::regprocedure),
  'TABLE(address text, phone text, facebook_url text, maps_url text, map_lat double precision, map_lng double precision)',
  'public_contact returns only the public contact details');
select is((select count(*)::int from public.public_rooms()), 2, 'anon can read the room list');
select throws_ok($$ select public.run_daily_billing('2027-01-05') $$, '42501', null, 'anon cannot run the daily job');
reset role;

-- ---------------------------------------------------------------------------------------
-- Money: double confirm, over-allocation, void.
-- ---------------------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-000000000001');
select lives_ok($$
  select public.confirm_payment('f0000000-0000-0000-0000-00000000000b',
    '[{"charge_id": "e0000000-0000-0000-0000-0000000000bb", "amount_centavos": 15000}]')
$$, 'admin confirms B''s GCash payment');
select throws_ok($$
  select public.confirm_payment('f0000000-0000-0000-0000-00000000000b',
    '[{"charge_id": "e0000000-0000-0000-0000-0000000000bb", "amount_centavos": 15000}]')
$$, '23514', null, 'confirming the same payment again is refused');
select is((select count(*)::int from public.receipts where payment_id = 'f0000000-0000-0000-0000-00000000000b'), 1, 'exactly one receipt for it');
select is((select count(*)::int from public.payment_allocations where payment_id = 'f0000000-0000-0000-0000-00000000000b' and voided_at is null), 1, 'exactly one allocation for it');
select throws_ok(format($$
  insert into public.payment_allocations (payment_id, charge_id, amount_centavos) values (%L, 'e0000000-0000-0000-0000-00000000000b', 1)
$$, :'b_cash'), null, null, 'allocations can never exceed the payment amount');
select throws_ok(format($$
  select public.record_payment('d0000000-0000-0000-0000-00000000000b', '2026-02-12', 400000, 'cash', null, null, null,
    '[{"charge_id": "e0000000-0000-0000-0000-00000000000b", "amount_centavos": 300000}]')
$$), null, null, 'allocations can never exceed what a bill still owes');
select lives_ok(format($$ select public.void_payment(%L, 'Recorded twice') $$, :'b_cash'), 'admin voids B''s cash payment');
select is((select owed_centavos from public.charge_balances where charge_id = 'e0000000-0000-0000-0000-00000000000b'), 350000::bigint,
  'voiding restores what the bill owes');
select isnt((select voided_at from public.receipts where payment_id = :'b_cash'), null, 'the voided payment''s receipt is marked VOID');
select throws_ok($$ delete from public.charges where id = 'e0000000-0000-0000-0000-00000000000b' $$, null, null,
  'money rows are never deleted, even by an admin');
reset role;

select * from finish();
rollback;
