-- Dalilak – 0023: booking check-in and the per-person booking fee (decision by Yousef, 20 Dec 2026).
--  * Every booking gets a check-in code. The customer shows it as a QR code; the shop scans or types it in
--    its dashboard, which marks the booking as arrived (once) with the number of people.
--  * The shop pays Dalilak a fee per person (default 1 €, market_settings.booking_fee_per_person) for each
--    booking that arrived (checked in) or that the shop marked done. Yousef invoices monthly
--    (admin_booking_invoice); no payment in the app.
--  * A shop must accept these booking terms in its dashboard before it can turn bookings on; the time is stored.
-- Needs 0021 and 0022. Run once in the Supabase SQL editor (safe to run again).

alter table public.market_settings add column if not exists booking_fee_per_person numeric(6, 2) not null default 1
  check (booking_fee_per_person >= 0);
alter table public.market_settings add column if not exists booking_terms_version text not null default '2026-12-20';

alter table public.listings add column if not exists booking_terms_accepted_at timestamptz;

alter table public.bookings add column if not exists checkin_code text;
alter table public.bookings add column if not exists checked_in_at timestamptz;
alter table public.bookings add column if not exists checked_in_people int check (checked_in_people between 1 and 50);
update public.bookings set checkin_code = upper(substr(md5(random()::text || id::text), 1, 6)) where checkin_code is null;
alter table public.bookings alter column checkin_code set not null;
create unique index if not exists bookings_code_idx on public.bookings (listing_id, checkin_code);

-- 6 characters without 0/O/1/I so they are easy to read out.
create or replace function public.new_checkin_code()
returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6)
$$;

-- Same as 0021, but returns the booking id and its check-in code ({"id":…, "code":"…"}).
drop function if exists public.submit_booking(bigint, jsonb);
create function public.submit_booking(p_listing_id bigint, p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  l public.listings;
  v_id bigint;
  v_code text;
  v_day date := (p ->> 'day')::date;
begin
  select * into l from public.listings where id = p_listing_id and status = 'active';
  if not found or not public.premium_active(l) or l.booking_mode = 'off' or l.temp_closed then raise exception 'booking_off'; end if;
  if v_day < public.today_brussels() or v_day > public.today_brussels() + 120 then raise exception 'bad_day'; end if;
  if (select count(*) from public.bookings where listing_id = p_listing_id and created_at > now() - interval '10 minutes') >= 15
     or (select count(*) from public.bookings where created_at > now() - interval '10 minutes') >= 60 then
    raise exception 'busy';
  end if;
  loop
    v_code := public.new_checkin_code();
    exit when not exists (select 1 from public.bookings where listing_id = p_listing_id and checkin_code = v_code);
  end loop;
  insert into public.bookings (listing_id, kind, name, phone, day, time_text, people, note, checkin_code)
  values (p_listing_id, l.booking_mode, trim(p ->> 'name'), trim(p ->> 'phone'), v_day, trim(p ->> 'time'),
          case when l.booking_mode = 'table' then nullif(p ->> 'people', '')::int end,
          nullif(left(trim(p ->> 'note'), 500), ''), v_code)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'code', v_code);
end $$;

-- The shop scans/types the customer's code: marks the booking as arrived once.
-- Returns {"result": ok|already|not_found|cancelled, "booking": {...}}.
create or replace function public.owner_checkin(p_token text, p_code text, p_people int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
  b public.bookings;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '^.*-', ''));
begin
  v_code := regexp_replace(v_code, '[^A-Z0-9]', '', 'g');
  select * into b from public.bookings where listing_id = l.id and checkin_code = v_code;
  if not found then return jsonb_build_object('result', 'not_found'); end if;
  if b.status = 'cancelled' then return jsonb_build_object('result', 'cancelled', 'booking', to_jsonb(b)); end if;
  if b.checked_in_at is not null then return jsonb_build_object('result', 'already', 'booking', to_jsonb(b)); end if;
  update public.bookings
     set checked_in_at = now(), status = 'done',
         checked_in_people = greatest(1, least(50, coalesce(p_people, b.people, 1)))
   where id = b.id
  returning * into b;
  return jsonb_build_object('result', 'ok', 'booking', to_jsonb(b));
end $$;

-- People billed for a booking: those who checked in, else the booked number when the shop marked it done.
create or replace function public.booking_billed_people(b public.bookings)
returns int language sql immutable set search_path = '' as $$
  select case when b.checked_in_at is not null then coalesce(b.checked_in_people, b.people, 1)
              when b.status = 'done' then coalesce(b.people, 1)
              else 0 end
$$;

-- Dashboard: same as 0021 + booking terms and this month's fee so far.
create or replace function public.owner_get(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
  s public.market_settings;
  m_start date := date_trunc('month', public.today_brussels())::date;
  ppl int;
begin
  select * into s from public.market_settings where id = 1;
  select coalesce(sum(public.booking_billed_people(b)), 0) into ppl
    from public.bookings b where b.listing_id = l.id and b.day >= m_start and b.day < (m_start + interval '1 month')::date;
  return jsonb_build_object(
    'listing', jsonb_build_object('id', l.id, 'slug', l.slug, 'name', l.name, 'phone', l.phone, 'website', l.website,
      'description', l.description, 'offer_text', l.offer_text, 'hours', l.hours, 'temp_closed', l.temp_closed,
      'booking_mode', l.booking_mode, 'premium_until', l.premium_until,
      'booking_terms_accepted_at', l.booking_terms_accepted_at),
    'booking_fee', jsonb_build_object('per_person', s.booking_fee_per_person, 'month_people', ppl,
      'month_total', ppl * s.booking_fee_per_person),
    'bookings', coalesce((select jsonb_agg(to_jsonb(b) order by b.day, b.id) from public.bookings b
                           where b.listing_id = l.id and b.day >= public.today_brussels() - 30), '[]'::jsonb),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'title', o.title, 'discount_percent', o.discount_percent,
                           'description', o.description, 'starts_on', o.starts_on, 'ends_on', o.ends_on, 'is_active', o.is_active,
                           'has_coupon', o.has_coupon,
                           'redeemed', (select count(*) from public.coupon_redemptions r where r.offer_id = o.id)) order by o.ends_on desc)
                         from public.offers o where o.listing_id = l.id), '[]'::jsonb));
end $$;

-- Same as 0021; turning bookings on needs the booking terms (accept_booking_terms = true once).
create or replace function public.owner_save(p_token text, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.listings := public.owner_listing(p_token);
  v_site text := nullif(trim(p ->> 'website'), '');
  v_mode text := coalesce(p ->> 'booking_mode', l.booking_mode);
  v_accepted timestamptz := l.booking_terms_accepted_at;
begin
  if v_site is not null and v_site !~* '^https?://' then raise exception 'bad_website'; end if;
  if jsonb_typeof(coalesce(p -> 'hours', '{}')) <> 'object' or char_length((p -> 'hours')::text) > 2000
     or jsonb_typeof(coalesce(p -> 'description', '{}')) <> 'object' or char_length((p -> 'description')::text) > 6000
     or jsonb_typeof(coalesce(p -> 'offer_text', '{}')) <> 'object' or char_length((p -> 'offer_text')::text) > 1200 then
    raise exception 'bad_form';
  end if;
  if v_accepted is null and coalesce((p ->> 'accept_booking_terms')::boolean, false) then v_accepted := now(); end if;
  if v_mode <> 'off' and v_accepted is null then raise exception 'booking_terms_needed'; end if;
  update public.listings set
    phone = coalesce(nullif(trim(p ->> 'phone'), ''), phone),
    website = v_site,
    description = coalesce(p -> 'description', description),
    offer_text = coalesce(p -> 'offer_text', offer_text),
    hours = coalesce(p -> 'hours', hours),
    temp_closed = coalesce((p ->> 'temp_closed')::boolean, temp_closed),
    booking_mode = v_mode,
    booking_terms_accepted_at = v_accepted
  where id = l.id;
end $$;

-- Monthly invoice list for Yousef: per shop, bookings and people billed in the month (by booking day),
-- plus confirmed bookings of past days that were never checked in (to follow up).
create or replace function public.admin_booking_invoice(p_month date)
returns table (listing_id bigint, name text, phone text, bookings bigint, people bigint, amount numeric, unchecked bigint)
language plpgsql security definer set search_path = '' as $$
declare
  m_start date := date_trunc('month', p_month)::date;
  fee numeric;
begin
  perform public.assert_admin();
  select booking_fee_per_person into fee from public.market_settings where id = 1;
  return query
    select l.id, l.name, l.phone,
           count(*) filter (where public.booking_billed_people(b) > 0),
           coalesce(sum(public.booking_billed_people(b)), 0)::bigint,
           coalesce(sum(public.booking_billed_people(b)), 0) * fee,
           count(*) filter (where b.status in ('new', 'confirmed') and b.checked_in_at is null and b.day < public.today_brussels())
      from public.bookings b join public.listings l on l.id = b.listing_id
     where b.day >= m_start and b.day < (m_start + interval '1 month')::date
     group by l.id, l.name, l.phone
     order by 6 desc, 2;
end $$;

-- admin_save_market_settings: same as 0022 + booking fee.
create or replace function public.admin_save_market_settings(p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  update public.market_settings set
    free_below    = coalesce((p ->> 'free_below')::numeric, free_below),
    low_fee       = coalesce((p ->> 'low_fee')::numeric, low_fee),
    mid_from      = coalesce((p ->> 'mid_from')::numeric, mid_from),
    mid_fee       = coalesce((p ->> 'mid_fee')::numeric, mid_fee),
    high_from     = coalesce((p ->> 'high_from')::numeric, high_from),
    high_fee      = coalesce((p ->> 'high_fee')::numeric, high_fee),
    featured_fee  = coalesce((p ->> 'featured_fee')::numeric, featured_fee),
    featured_days = coalesce((p ->> 'featured_days')::int, featured_days),
    ad_video_fee = coalesce((p ->> 'ad_video_fee')::numeric, ad_video_fee),
    ad_week1_fee = coalesce((p ->> 'ad_week1_fee')::numeric, ad_week1_fee),
    ad_week2_fee = coalesce((p ->> 'ad_week2_fee')::numeric, ad_week2_fee),
    ad_week4_fee = coalesce((p ->> 'ad_week4_fee')::numeric, ad_week4_fee),
    ad_bundle_fee = coalesce((p ->> 'ad_bundle_fee')::numeric, ad_bundle_fee),
    sub_month_fee = coalesce((p ->> 'sub_month_fee')::numeric, sub_month_fee),
    sub_3month_fee = coalesce((p ->> 'sub_3month_fee')::numeric, sub_3month_fee),
    terms_version = coalesce(nullif(trim(p ->> 'terms_version'), ''), terms_version),
    booking_fee_per_person = coalesce((p ->> 'booking_fee_per_person')::numeric, booking_fee_per_person),
    updated_at    = now()
  where id = 1;
end $$;

revoke execute on function public.new_checkin_code(), public.submit_booking(bigint, jsonb), public.owner_checkin(text, text, int),
  public.booking_billed_people(public.bookings), public.owner_get(text), public.owner_save(text, jsonb),
  public.admin_booking_invoice(date), public.admin_save_market_settings(jsonb)
  from public, anon, authenticated;
grant execute on function public.submit_booking(bigint, jsonb), public.owner_checkin(text, text, int),
  public.owner_get(text), public.owner_save(text, jsonb) to anon, authenticated;
grant execute on function public.admin_booking_invoice(date), public.admin_save_market_settings(jsonb) to authenticated;
