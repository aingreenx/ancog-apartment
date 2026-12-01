-- Forced password change (audit M3).
--
-- Before: the change-password page cleared must_change_password by calling
-- public.mark_password_changed(), which any signed-in user could call directly through
-- the API, skipping the change and keeping the admin's temporary password.
--
-- Now: the flag is cleared only when the password itself changes, by a trigger on
-- auth.users. Supabase Auth updates encrypted_password on updateUser({ password }).
--
-- An admin password reset also changes encrypted_password, so it clears the flag too;
-- resetPassword (src/app/admin/tenants/[tenancyId]/actions.ts) sets it back to true
-- right after, so the tenant must still choose their own password.

revoke execute on function public.mark_password_changed() from authenticated;

create function private.clear_must_change_password()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set must_change_password = false
  where id = new.id and must_change_password;
  return null;
end;
$$;

revoke execute on function private.clear_must_change_password() from public, anon, authenticated;

create trigger on_password_change_clear_flag
after update of encrypted_password on auth.users
for each row
when (old.encrypted_password is distinct from new.encrypted_password)
execute function private.clear_must_change_password();
