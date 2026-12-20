-- Dalilak – 0021: tools for subscribed shops (decision by Yousef, 20 Dec 2026).
--  * Opening hours and "temporarily closed" (shown as open now / closed on the shop page).
--  * Bookings: a table or an appointment request from the shop page. Stored here and also sent by the
--    customer to the shop on WhatsApp. Only for subscribed shops with booking turned on.
--  * QR coupons: an offer can have a coupon; the customer shows a code/QR in the shop, the shop checks it
--    once in its dashboard.
--  * Shop dashboard («لوحة المحل»): no account. Yousef creates a private link per shop (admin_owner_link);
--    the link works only while the shop's subscription is active. Only a hash of the key is stored.
-- Run once in the Supabase SQL editor (safe to run again).

alter table public.listings add column if not exists hours jsonb not null default '{}'::jsonb;
alter table public.listings add column if not exists temp_closed boolean not null default false;
alter table public.listings add column if not exists booking_mode text not null default 'off';
alter table public.listings drop constraint if exists listings_booking_mode_check;
alter table public.listings add constraint listings_booking_mode_check check (booking_mode in ('off', 'table', 'appointment'));
alter table public.offers add column if not exists has_coupon boolean not null default false;

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id         bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  kind       text not null check (kind in ('table', 'appointment')),
  name       text not null check (char_length(name) between 2 and 80),
  phone      text not null check (char_length(phone) between 6 and 30),
  day        date not null,
  time_text  text not null check (char_length(time_text) between 1 and 20),
  people     int check (people between 1 and 50),
  note       text check (char_length(note) <= 500),
  status     text not null default 'new' check (status in ('new', 'confirmed', 'cancelled', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists bookings_listing_idx on public.bookings (listing_id, day);
revoke all on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;          -- admin only (RLS)
alter table public.bookings enable row level security;
drop policy if exists bookings_admin on public.bookings;
create policy bookings_admin on public.bookings for select using (public.is_admin());

create or replace function public.submit_booking(p_listing_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  l public.listings;
  v_id bigint;
  v_day date := (p ->> 'day')::date;
begin
  select * into l from public.listings where id = p_listing_id and status = 'active';
  if not found or not public.premium_active(l) or l.booking_mode = 'off' then raise exception 'booking_off'; end if;
  if v_day < public.today_brussels() or v_day > public.today_brussels() + 120 then raise exception 'bad_day'; end if;
  if (select count(*) from public.bookings where listing_id = p_listing_id and created_at > now() - interval '10 minutes') >= 15
     or (select count(*) from public.bookings where created_at > now() - interval '10 minutes') >= 60 then
    raise exception 'busy';
  end if;
  insert into public.bookings (listing_id, kind, name, phone, day, time_text, people, note)
  values (p_listing_id, l.booking_mode, trim(p ->> 'name'), trim(p ->> 'phone'), v_day, trim(p ->> 'time'),
          case when l.booking_mode = 'table' then nullif(p ->> 'people', '')::int end,
          nullif(left(trim(p ->> 'note'), 500), ''))
  returning id into v_id;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Coupons
-- ---------------------------------------------------------------------------
create table if not exists public.coupon_redemptions (
  offer_id    bigint not null references public.offers on delete cascade,
  code        text not null check (code ~ '^[A-Z0-9]{6}$'),
  redeemed_at timestamptz not null default now(),
  primary key (offer_id, code)
);
revoke all on public.coupon_redemptions from anon, authenticated;
grant select on public.coupon_redemptions to authenticated;   -- admin only (RLS)
alter table public.coupon_redemptions enable row level security;
drop policy if exists coupon_redemptions_admin on public.coupon_redemptions;
create policy coupon_redemptions_admin on public.coupon_redemptions for select using (public.is_admin());

-- Offers: same as 0017 plus has_coupon.
create or replace function public.admin_save_offer(p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := p_id;
begin
  perform public.assert_admin();
  if v_id is null then
    insert into public.offers (listing_id, title, discount_percent, description, starts_on, ends_on, is_active, is_ramadan, has_coupon)
    values ((p ->> 'listing_id')::bigint, trim(p ->> 'title'), (p ->> 'discount_percent')::int,
            nullif(trim(p ->> 'description'), ''), (p ->> 'starts_on')::date, (p ->> 'ends_on')::date,
            coalesce((p ->> 'is_active')::boolean, true), coalesce((p ->> 'is_ramadan')::boolean, false),
            coalesce((p ->> 'has_coupon')::boolean, false))
    returning id into v_id;
  else
    update public.offers set
      listing_id = (p ->> 'listing_id')::bigint,
      title = trim(p ->> 'title'),
      discount_percent = (p ->> 'discount_percent')::int,
      description = nullif(trim(p ->> 'description'), ''),
      starts_on = (p ->> 'starts_on')::date,
      ends_on = (p ->> 'ends_on')::date,
      is_active = coalesce((p ->> 'is_active')::boolean, is_active),
      is_ramadan = coalesce((p ->> 'is_ramadan')::boolean, is_ramadan),
      has_coupon = coalesce((p ->> 'has_coupon')::boolean, has_coupon)
    where id = v_id;
    if not found then raise exception 'offer_not_found'; end if;
  end if;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Shop dashboard (private link, subscribed shops only)
-- ---------------------------------------------------------------------------
create table if not exists public.owner_access (
  listing_id   bigint primary key references public.listings on delete cascade,
  token_hash   text not null unique,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);
revoke all on public.owner_access from anon, authenticated;
alter table public.owner_access enable row level security;   -- no policy: only the functions below read it

create or replace function public.owner_hash(p_token text)
returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
$$;

-- New private link for a shop (the old one stops working). Returns the key once; only its hash is kept.
create or replace function public.admin_owner_link(p_listing_id bigint)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  perform public.assert_admin();
  if not exists (select 1 from public.listings where id = p_listing_id) then raise exception 'listing_not_found'; end if;
  insert into public.owner_access (listing_id, token_hash) values (p_listing_id, public.owner_hash(v_token))
  on conflict (listing_id) do update set token_hash = excluded.token_hash, created_at = now(), last_used_at = null;
  return v_token;
end $$;

create or replace function public.admin_revoke_owner_link(p_listing_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.owner_access where listing_id = p_listing_id;
end $$;

create or replace function public.admin_has_owner_link(p_listing_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return exists (select 1 from public.owner_access where listing_id = p_listing_id);
end $$;

-- The shop of a key, only while its subscription is active.
create or replace function public.owner_listing(p_token text)
returns public.listings language plpgsql security definer set search_path = '' as $$
declare
  l public.listings;
begin
  select li.* into l from public.owner_access a join public.listings li on li.id = a.listing_id
   where a.token_hash = public.owner_hash(p_token) and char_length(p_token) = 64;
  if not found then raise exception 'no_access'; end if;
  if not public.premium_active(l) then raise exception 'not_subscribed'; end if;
  update public.owner_access set last_used_at = now() where listing_id = l.id;
  return l;
end $$;

create or replace function public.owner_get(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
begin
  return jsonb_build_object(
    'listing', jsonb_build_object('id', l.id, 'slug', l.slug, 'name', l.name, 'phone', l.phone, 'website', l.website,
      'description', l.description, 'offer_text', l.offer_text, 'hours', l.hours, 'temp_closed', l.temp_closed,
      'booking_mode', l.booking_mode, 'premium_until', l.premium_until),
    'bookings', coalesce((select jsonb_agg(to_jsonb(b) order by b.day, b.id) from public.bookings b
                           where b.listing_id = l.id and b.day >= public.today_brussels() - 30), '[]'::jsonb),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'title', o.title, 'discount_percent', o.discount_percent,
                           'description', o.description, 'starts_on', o.starts_on, 'ends_on', o.ends_on, 'is_active', o.is_active,
                           'has_coupon', o.has_coupon,
                           'redeemed', (select count(*) from public.coupon_redemptions r where r.offer_id = o.id)) order by o.ends_on desc)
                         from public.offers o where o.listing_id = l.id), '[]'::jsonb));
end $$;

create or replace function public.owner_save(p_token text, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
  v_site text := nullif(trim(p ->> 'website'), '');
begin
  if v_site is not null and v_site !~* '^https?://' then raise exception 'bad_website'; end if;
  if jsonb_typeof(coalesce(p -> 'hours', '{}')) <> 'object' or char_length((p -> 'hours')::text) > 2000
     or jsonb_typeof(coalesce(p -> 'description', '{}')) <> 'object' or char_length((p -> 'description')::text) > 6000
     or jsonb_typeof(coalesce(p -> 'offer_text', '{}')) <> 'object' or char_length((p -> 'offer_text')::text) > 1200 then
    raise exception 'bad_form';
  end if;
  update public.listings set
    phone = coalesce(nullif(trim(p ->> 'phone'), ''), phone),
    website = v_site,
    description = coalesce(p -> 'description', description),
    offer_text = coalesce(p -> 'offer_text', offer_text),
    hours = coalesce(p -> 'hours', hours),
    temp_closed = coalesce((p ->> 'temp_closed')::boolean, temp_closed),
    booking_mode = coalesce(p ->> 'booking_mode', booking_mode)
  where id = l.id;
end $$;

create or replace function public.owner_set_booking(p_token text, p_id bigint, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
begin
  update public.bookings set status = p_status where id = p_id and listing_id = l.id;
  if not found then raise exception 'booking_not_found'; end if;
end $$;

-- Offers of the shop itself (same checks as the table: 1–100 %, end after start).
create or replace function public.owner_save_offer(p_token text, p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
  v_id bigint := p_id;
begin
  if v_id is null then
    insert into public.offers (listing_id, title, discount_percent, description, starts_on, ends_on, is_active, has_coupon)
    values (l.id, trim(p ->> 'title'), (p ->> 'discount_percent')::int, nullif(trim(p ->> 'description'), ''),
            (p ->> 'starts_on')::date, (p ->> 'ends_on')::date, coalesce((p ->> 'is_active')::boolean, true),
            coalesce((p ->> 'has_coupon')::boolean, false))
    returning id into v_id;
  else
    update public.offers set
      title = trim(p ->> 'title'), discount_percent = (p ->> 'discount_percent')::int,
      description = nullif(trim(p ->> 'description'), ''),
      starts_on = (p ->> 'starts_on')::date, ends_on = (p ->> 'ends_on')::date,
      is_active = coalesce((p ->> 'is_active')::boolean, is_active),
      has_coupon = coalesce((p ->> 'has_coupon')::boolean, has_coupon)
    where id = v_id and listing_id = l.id;
    if not found then raise exception 'offer_not_found'; end if;
  end if;
  return v_id;
end $$;

-- Check a customer's coupon («D-<offer>-<code>» or just the 6 characters) once.
create or replace function public.owner_redeem_coupon(p_token text, p_offer_id bigint, p_code text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
  o public.offers;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  select * into o from public.offers where id = p_offer_id and listing_id = l.id;
  if not found or not o.has_coupon then return 'no_coupon'; end if;
  if not o.is_active or public.today_brussels() not between o.starts_on and o.ends_on then return 'not_running'; end if;
  if v_code !~ '^[A-Z0-9]{6}$' then return 'bad_code'; end if;
  insert into public.coupon_redemptions (offer_id, code) values (o.id, v_code) on conflict do nothing;
  if not found then return 'already_used'; end if;
  return 'ok';
end $$;

revoke execute on function
  public.submit_booking(bigint, jsonb), public.admin_save_offer(bigint, jsonb), public.owner_hash(text),
  public.admin_owner_link(bigint), public.admin_revoke_owner_link(bigint), public.admin_has_owner_link(bigint),
  public.owner_listing(text), public.owner_get(text), public.owner_save(text, jsonb),
  public.owner_set_booking(text, bigint, text), public.owner_save_offer(text, bigint, jsonb),
  public.owner_redeem_coupon(text, bigint, text)
from public, anon, authenticated;
grant execute on function
  public.submit_booking(bigint, jsonb), public.owner_get(text), public.owner_save(text, jsonb),
  public.owner_set_booking(text, bigint, text), public.owner_save_offer(text, bigint, jsonb),
  public.owner_redeem_coupon(text, bigint, text)
to anon, authenticated;
grant execute on function
  public.admin_save_offer(bigint, jsonb), public.admin_owner_link(bigint), public.admin_revoke_owner_link(bigint),
  public.admin_has_owner_link(bigint)
to authenticated;
