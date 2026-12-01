-- Landing page: the Google Maps share link (for "Get directions") and the pin it points
-- to (for the map shown on the page). Set in Settings; the app reads the pin from the link.
alter table public.app_settings
  add column maps_url text
    check (maps_url is null or (
      maps_url ~ '^https://(maps\.app\.goo\.gl/|goo\.gl/maps/|(www\.)?google\.[a-z.]+/maps)'
      and length(maps_url) <= 300
    )),
  add column map_lat double precision check (map_lat is null or map_lat between -90 and 90),
  add column map_lng double precision check (map_lng is null or map_lng between -180 and 180),
  add constraint app_settings_map_pin_complete check ((map_lat is null) = (map_lng is null));

-- The return type changes, so replace the function.
drop function public.public_contact();
create function public.public_contact()
returns table (
  address text, phone text, facebook_url text, maps_url text,
  map_lat double precision, map_lng double precision
)
language sql stable security definer set search_path = '' as $$
  select s.apartment_address, s.contact_phone, s.facebook_url, s.maps_url, s.map_lat, s.map_lng
  from public.app_settings s;
$$;
revoke all on function public.public_contact() from public;
grant execute on function public.public_contact() to anon, authenticated;
