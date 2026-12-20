-- Dalilak – 0024: Bruno, Yousef's bear, is the face of the app (decision by Yousef, 20 Dec 2026).
--  * bruno_settings (one row): links to Bruno's channels (defaults = the Bruno in Brussels accounts Yousef gave) (YouTube, TikTok, Instagram, Facebook), the live cam
--    and his latest video. Public to read, only the admin changes them (/admin/bruno).
--  * bruno_picks: «برونو بيرشّح», Bruno's pick of the week: a shop, or one of its offers, with a short line from
--    Bruno and dates. A pick is public only while today (Brussels) is between its dates and its shop is active.
--    A pick can be paid by the shop (is_paid): the app then labels it «إعلان» (EU law). No payment in the app.
-- Run once in the Supabase SQL editor (safe to run again).

create table if not exists public.bruno_settings (
  id            smallint primary key default 1 check (id = 1),
  youtube_url   text default 'https://www.youtube.com/@brunoinbrussels' check (youtube_url ~ '^https://'),
  tiktok_url    text default 'https://www.tiktok.com/@brunoinbrussels' check (tiktok_url ~ '^https://'),
  instagram_url text default 'https://www.instagram.com/brunoinbrussels' check (instagram_url ~ '^https://'),
  facebook_url  text default 'https://www.facebook.com/brunoinbrusselsbe' check (facebook_url ~ '^https://'),
  live_url      text check (live_url ~ '^https://'),
  video_url     text check (video_url ~ '^https://'),
  updated_at    timestamptz not null default now()
);
insert into public.bruno_settings (id) values (1) on conflict (id) do nothing;

revoke all on public.bruno_settings from anon, authenticated;
grant select on public.bruno_settings to anon, authenticated;
alter table public.bruno_settings enable row level security;
drop policy if exists bruno_settings_read on public.bruno_settings;
create policy bruno_settings_read on public.bruno_settings for select using (true);

create table if not exists public.bruno_picks (
  id         bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  offer_id   bigint references public.offers on delete set null,
  note       text check (char_length(note) <= 200),   -- Bruno's words about the place
  starts_on  date not null,
  ends_on    date not null,
  is_paid    boolean not null default false,          -- paid by the shop: labelled «إعلان»
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index if not exists bruno_picks_ends_idx on public.bruno_picks (ends_on);

revoke all on public.bruno_picks from anon, authenticated;
grant select on public.bruno_picks to anon, authenticated;
alter table public.bruno_picks enable row level security;
drop policy if exists bruno_picks_select on public.bruno_picks;
create policy bruno_picks_select on public.bruno_picks for select
  using (
    (starts_on <= public.today_brussels()
     and ends_on >= public.today_brussels()
     and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'active'))
    or public.is_admin()
  );

create or replace function public.admin_save_bruno_settings(p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  update public.bruno_settings set
    youtube_url   = nullif(trim(p ->> 'youtube_url'), ''),
    tiktok_url    = nullif(trim(p ->> 'tiktok_url'), ''),
    instagram_url = nullif(trim(p ->> 'instagram_url'), ''),
    facebook_url  = nullif(trim(p ->> 'facebook_url'), ''),
    live_url      = nullif(trim(p ->> 'live_url'), ''),
    video_url     = nullif(trim(p ->> 'video_url'), ''),
    updated_at    = now()
  where id = 1;
end $$;

-- Create (p_id null) or update a pick. The offer, when given, must belong to the same shop. Returns the id.
create or replace function public.admin_save_bruno_pick(p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := p_id;
  v_listing bigint := (p ->> 'listing_id')::bigint;
  v_offer bigint := nullif(p ->> 'offer_id', '')::bigint;
begin
  perform public.assert_admin();
  if v_offer is not null and not exists (select 1 from public.offers o where o.id = v_offer and o.listing_id = v_listing) then
    raise exception 'offer_not_of_shop';
  end if;
  if v_id is null then
    insert into public.bruno_picks (listing_id, offer_id, note, starts_on, ends_on, is_paid)
    values (v_listing, v_offer, nullif(trim(p ->> 'note'), ''), (p ->> 'starts_on')::date, (p ->> 'ends_on')::date,
            coalesce((p ->> 'is_paid')::boolean, false))
    returning id into v_id;
  else
    update public.bruno_picks set
      listing_id = v_listing, offer_id = v_offer, note = nullif(trim(p ->> 'note'), ''),
      starts_on = (p ->> 'starts_on')::date, ends_on = (p ->> 'ends_on')::date,
      is_paid = coalesce((p ->> 'is_paid')::boolean, is_paid)
    where id = v_id;
    if not found then raise exception 'pick_not_found'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.admin_delete_bruno_pick(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.bruno_picks where id = p_id;
  if not found then raise exception 'pick_not_found'; end if;
end $$;

revoke execute on function public.admin_save_bruno_settings(jsonb), public.admin_save_bruno_pick(bigint, jsonb),
  public.admin_delete_bruno_pick(bigint) from public, anon, authenticated;
grant execute on function public.admin_save_bruno_settings(jsonb), public.admin_save_bruno_pick(bigint, jsonb),
  public.admin_delete_bruno_pick(bigint) to authenticated;

-- Price of a paid «برونو بيرشّح» week (decision by Yousef 20 Dec 2026: 40 €/week), shown on /advertise.
alter table public.market_settings add column if not exists bruno_pick_fee numeric(8, 2) not null default 40 check (bruno_pick_fee >= 0);

-- admin_save_market_settings: same as 0023 + bruno_pick_fee.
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
    bruno_pick_fee = coalesce((p ->> 'bruno_pick_fee')::numeric, bruno_pick_fee),
    updated_at    = now()
  where id = 1;
end $$;
revoke execute on function public.admin_save_market_settings(jsonb) from public, anon, authenticated;
grant execute on function public.admin_save_market_settings(jsonb) to authenticated;
