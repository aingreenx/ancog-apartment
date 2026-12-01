-- Landing page footer: an exact map link and viewing hours, both optional (Settings).
alter table public.app_settings
  add column maps_url text
    check (maps_url is null or (
      maps_url ~ '^https://(maps\.app\.goo\.gl/|goo\.gl/maps/|(www\.)?google\.[a-z.]+/maps)'
      and length(maps_url) <= 300
    )),
  add column viewing_hours text
    check (viewing_hours is null or length(trim(viewing_hours)) between 1 and 60);

-- The return type changes, so replace the function.
drop function public.public_contact();
create function public.public_contact()
returns table (address text, phone text, facebook_url text, maps_url text, viewing_hours text)
language sql stable security definer set search_path = '' as $$
  select s.apartment_address, s.contact_phone, s.facebook_url, s.maps_url, s.viewing_hours
  from public.app_settings s;
$$;
revoke all on function public.public_contact() from public;
grant execute on function public.public_contact() to anon, authenticated;
