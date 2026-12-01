-- Landing page: optional public contact details, set in Settings. Shown on the public
-- page only when filled in.
alter table public.app_settings
  add column contact_phone text
    check (contact_phone is null or contact_phone ~ '^09[0-9]{9}$'),
  add column facebook_url text
    check (facebook_url is null or (facebook_url ~ '^https://(www\.|m\.)?(facebook|fb)\.com/' and length(facebook_url) <= 200));

-- What the public page may show, and nothing more: room numbers, rents and whether
-- each is free; the address and contact details. Callable without signing in.
create function public.public_rooms()
returns table (room_number smallint, rent_centavos bigint, vacant boolean)
language sql stable security definer set search_path = '' as $$
  select r.number, r.base_rent_centavos,
         not exists (
           select 1 from public.tenancies t where t.room_id = r.id and t.status = 'active'
         )
  from public.rooms r
  order by r.number;
$$;

create function public.public_contact()
returns table (address text, phone text, facebook_url text)
language sql stable security definer set search_path = '' as $$
  select s.apartment_address, s.contact_phone, s.facebook_url from public.app_settings s;
$$;

revoke all on function public.public_rooms() from public;
revoke all on function public.public_contact() from public;
grant execute on function public.public_rooms() to anon, authenticated;
grant execute on function public.public_contact() to anon, authenticated;
