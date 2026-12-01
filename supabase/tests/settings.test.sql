-- Settings (#26): only admins change settings and settings images; shape checks.
begin;
create extension if not exists pgtap with schema extensions;
truncate public.profiles, public.rooms, public.tenants, public.audit_log cascade;
select plan(21);

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('a0000000-0000-0000-0000-00000000000a', 'a@test.local');
insert into public.profiles (id, role, username, display_name, must_change_password) values
  ('a0000000-0000-0000-0000-000000000001', 'admin', 'admin', 'Admin', false),
  ('a0000000-0000-0000-0000-00000000000a', 'tenant', 'room1-a-0001', 'A', false);
insert into public.rooms (id, number, base_rent_centavos) values
  ('b0000000-0000-0000-0000-000000000001', 1, 350000),
  ('b0000000-0000-0000-0000-000000000002', 2, 350000);
insert into storage.objects (bucket_id, name, owner_id)
values ('settings', 'gcash-qr/00000000-0000-0000-0000-000000000000.png', 'a0000000-0000-0000-0000-000000000001');

create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

-- Tenant
select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.app_settings), 1, 'tenants can read the settings (GCash details)');
update public.app_settings set gcash_number = '09999999999';
select is((select count(*)::int from public.app_settings where gcash_number = '09999999999'), 0, 'tenants cannot change settings');
update public.rooms set meter_serial = 'X1';
select is((select count(*)::int from public.rooms where meter_serial = 'X1'), 0, 'tenants cannot change meter serials');
select is((select count(*)::int from storage.objects where bucket_id = 'settings'), 0, 'tenants cannot list settings images');
select throws_ok($$
  insert into storage.objects (bucket_id, name) values ('settings', 'gcash-qr/evil.png')
$$, '42501', null, 'tenants cannot upload settings images');
reset role;

-- Admin
select pg_temp.login('a0000000-0000-0000-0000-000000000001');
select lives_ok($$
  update public.app_settings set gcash_name = 'MARIA A.', gcash_number = '09171234567', gcash_qr_path = 'gcash-qr/x.png'
$$, 'admins can change the GCash details');
select has_trigger('public', 'app_settings', 'app_settings_touch', 'updated_at is kept current');
select throws_ok($$ update public.app_settings set gcash_number = '0917 123 4567' $$, '23514', null,
  'the GCash number is stored as 11 digits');
select throws_ok($$ update public.app_settings set gcash_number = '12345' $$, '23514', null,
  'a wrong GCash number is refused');
select is((select count(*)::int from storage.objects where bucket_id = 'settings'), 1, 'admins can see settings images');
select lives_ok($$ update public.app_settings set contact_phone = '09171234567', facebook_url = 'https://www.facebook.com/ancog.apartment' $$,
  'admins can set the public contact details');
select throws_ok($$ update public.app_settings set contact_phone = '12345' $$, '23514', null, 'a wrong contact number is refused');
select throws_ok($$ update public.app_settings set facebook_url = 'https://evil.example/x' $$, '23514', null,
  'only a Facebook link is accepted');
select lives_ok($$ update public.app_settings set maps_url = 'https://maps.app.goo.gl/abc123', viewing_hours = 'Daily, 9 AM to 6 PM' $$,
  'admins can set the map link and viewing hours');
select throws_ok($$ update public.app_settings set maps_url = 'https://evil.example/maps' $$, '23514', null,
  'only a Google Maps link is accepted');
select lives_ok($$ update public.rooms set meter_serial = 'AB123' where number = 1 $$, 'admins can set a meter serial');
select throws_ok($$ update public.rooms set meter_serial = 'AB123' where number = 2 $$, '23505', null,
  'one serial belongs to one room');
reset role;

-- Public page: anyone can see rooms, rents, vacancy and the contact details, nothing else.
set local role anon;
select is((select count(*)::int from public.public_rooms()), 2, 'anyone can list the rooms');
select is((select count(*)::int from public.public_rooms() where vacant), 2, 'and see which are free');
select is((select phone from public.public_contact()), '09171234567', 'and see the public contact number');
select is((select maps_url from public.public_contact()), 'https://maps.app.goo.gl/abc123', 'and the map link');
reset role;

select * from finish();
rollback;
