-- Dalilak – 0016: coordinates for «الأقرب لي» (closest places).
-- The scheduled GitHub job looks up each address once with OpenStreetMap Nominatim (free, 1 request/second)
-- and stores lat/lng. Changing a shop's address or city clears its coordinates, so the job looks it up again.
-- The visitor's own position never reaches the database: distances are computed in the browser.
-- Run once in the Supabase SQL editor (safe to run again).

alter table public.listings add column if not exists geo_checked_at timestamptz;

-- New address -> old coordinates are wrong: clear them (unless the same update sets new coordinates).
create or replace function public.listings_reset_geo()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.address, new.city) is distinct from (old.address, old.city)
     and (new.lat, new.lng) is not distinct from (old.lat, old.lng) then
    new.lat := null;
    new.lng := null;
    new.geo_checked_at := null;
  end if;
  return new;
end $$;
revoke execute on function public.listings_reset_geo() from public, anon, authenticated;
drop trigger if exists listings_reset_geo on public.listings;
create trigger listings_reset_geo before update of address, city on public.listings
  for each row execute function public.listings_reset_geo();

-- Places still to look up (active, with an address, never tried since the last address change).
create or replace function public.geocode_todo(p_limit int default 300)
returns table (id bigint, address text, city text, province text)
language sql stable security definer set search_path = '' as $$
  select l.id, l.address, l.city, l.province
    from public.listings l
   where l.status = 'active' and l.address is not null and l.lat is null and l.geo_checked_at is null
   order by l.id
   limit least(greatest(coalesce(p_limit, 300), 1), 1000)
$$;

-- Store the result of one lookup. Coordinates outside Belgium (a wrong match) are not stored;
-- null = not found. Either way the place is marked as checked so it is not looked up every day.
create or replace function public.set_listing_geo(p_id bigint, p_lat double precision, p_lng double precision)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  ok boolean := p_lat between 49.4 and 51.6 and p_lng between 2.5 and 6.5;
begin
  update public.listings
     set lat = case when ok then p_lat end,
         lng = case when ok then p_lng end,
         geo_checked_at = now()
   where id = p_id;
  return coalesce(ok, false);
end $$;

revoke execute on function public.geocode_todo(int), public.set_listing_geo(bigint, double precision, double precision)
  from public, anon, authenticated;
grant execute on function public.geocode_todo(int), public.set_listing_geo(bigint, double precision, double precision)
  to service_role;
