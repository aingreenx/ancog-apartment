-- Forced password change (audit M3): a tenant can't clear must_change_password without
-- actually changing the password. The flag is cleared by a trigger on auth.users when
-- the password itself changes. Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
truncate public.profiles, public.rooms, public.tenants, public.electricity_rates, public.audit_log cascade;
select plan(7);

insert into auth.users (id, email, encrypted_password) values
  ('a0000000-0000-0000-0000-00000000000a', 'tenant-a@test.local', 'temporary-hash'),
  ('a0000000-0000-0000-0000-00000000000b', 'tenant-b@test.local', 'temporary-hash');
insert into public.profiles (id, role, username, display_name, must_change_password) values
  ('a0000000-0000-0000-0000-00000000000a', 'tenant', 'room1-alpha-0001', 'Alpha', true),
  ('a0000000-0000-0000-0000-00000000000b', 'tenant', 'room2-bravo-0002', 'Bravo', true);

select is(
  has_function_privilege('authenticated', 'public.mark_password_changed()', 'execute'),
  false, 'signed-in users cannot execute mark_password_changed()');

-- A tenant calling the function directly through the API is refused.
select set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.mark_password_changed()$$, '42501', null,
  'a tenant calling mark_password_changed() gets permission denied');
reset role;
select is(
  (select must_change_password from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'),
  true, 'the flag is still set after the refused call');

-- Other updates to the login (e.g. a sign-in) leave the flag alone.
update auth.users set last_sign_in_at = now() where id = 'a0000000-0000-0000-0000-00000000000a';
select is(
  (select must_change_password from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'),
  true, 'signing in does not clear the flag');

-- Changing the password (what Supabase Auth does on updateUser) clears it.
update public.profiles set must_change_password = true where id = 'a0000000-0000-0000-0000-00000000000a';
update auth.users set encrypted_password = 'new-hash' where id = 'a0000000-0000-0000-0000-00000000000a';
select is(
  (select must_change_password from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'),
  false, 'changing the password clears the flag');
select is(
  (select must_change_password from public.profiles where id = 'a0000000-0000-0000-0000-00000000000b'),
  true, 'only for that user');

-- The trigger function can't be called on its own.
select is(
  has_function_privilege('authenticated', 'private.clear_must_change_password()', 'execute'),
  false, 'signed-in users cannot execute the trigger function');

select * from finish();
rollback;
