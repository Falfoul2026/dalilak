-- Dalilak – 0022: listing fees and terms for Buy & Sell and housing ads (decision by Yousef, 20 Dec 2026).
--  * No commission on the sale. A one-time fee per ad by its asking price, paid before the ad goes live:
--    under 500 € free, 500–999 € = 10 €, 1,000–99,999 € = 35 €, 100,000 € and more = 100 €. Optional "Featured" boost.
--    The amounts live in market_settings (one row) so Yousef can change them from /admin/ads.
--  * The seller must tick "I have read and agree to the terms". The server stores the terms version, the
--    time of agreement and the fee with the request (contact_messages), so it can be shown later as proof.
--  * Payment is manual (bank transfer / Payconiq) and Yousef marks it paid; an ad with an unpaid fee cannot
--    be made active.
-- Run once in the Supabase SQL editor (safe to run again).

create table if not exists public.market_settings (
  id            smallint primary key default 1 check (id = 1),
  free_below    numeric(12, 2) not null default 500    check (free_below >= 0),
  low_fee       numeric(8, 2)  not null default 10     check (low_fee >= 0),
  mid_from      numeric(12, 2) not null default 1000   check (mid_from >= 0),
  mid_fee       numeric(8, 2)  not null default 35     check (mid_fee >= 0),
  high_from     numeric(12, 2) not null default 100000 check (high_from >= 0),
  high_fee      numeric(8, 2)  not null default 100    check (high_fee >= 0),
  featured_fee  numeric(8, 2)  not null default 15     check (featured_fee >= 0),
  featured_days int            not null default 14     check (featured_days between 1 and 365),
  ad_video_fee   numeric(8, 2) not null default 150    check (ad_video_fee >= 0),   -- Bruno video + story on the Bruno in Brussels pages
  ad_week1_fee   numeric(8, 2) not null default 20     check (ad_week1_fee >= 0),   -- in-app ad, 1 week
  ad_week2_fee   numeric(8, 2) not null default 35     check (ad_week2_fee >= 0),   -- in-app ad, 2 weeks
  ad_week4_fee   numeric(8, 2) not null default 60     check (ad_week4_fee >= 0),   -- in-app ad, 4 weeks
  ad_bundle_fee  numeric(8, 2) not null default 190    check (ad_bundle_fee >= 0),   -- Bruno video + story + 4 weeks in the app
  sub_month_fee  numeric(8, 2) not null default 30     check (sub_month_fee >= 0),   -- shop subscription, 1 month
  sub_3month_fee numeric(8, 2) not null default 75     check (sub_3month_fee >= 0),   -- shop subscription, 3 months (offer)
  terms_version text           not null default '2026-12-20' check (char_length(terms_version) between 1 and 40),
  updated_at    timestamptz    not null default now(),
  check (mid_from >= free_below and high_from >= mid_from)
);
insert into public.market_settings (id) values (1) on conflict (id) do nothing;

revoke all on public.market_settings from anon, authenticated;
grant select on public.market_settings to anon, authenticated;
alter table public.market_settings enable row level security;
drop policy if exists market_settings_read on public.market_settings;
create policy market_settings_read on public.market_settings for select using (true);

alter table public.ads add column if not exists featured_until date;
alter table public.ads_private add column if not exists fee_eur numeric(8, 2) check (fee_eur >= 0);
alter table public.ads_private add column if not exists fee_paid boolean not null default false;
alter table public.ads_private add column if not exists terms_accepted_at timestamptz;

-- The fee for an asking price (null price = "on request" = treated as free until Yousef sets it).
create or replace function public.market_fee(p_price numeric)
returns numeric language sql stable security definer set search_path = '' as $$
  select case
    when p_price is null or p_price < s.free_below then 0
    when p_price >= s.high_from then s.high_fee
    when p_price >= s.mid_from then s.mid_fee
    else s.low_fee end
  from public.market_settings s where s.id = 1
$$;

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
    updated_at    = now()
  where id = 1;
end $$;

-- Contact forms (same as 0014) + for 'sell': a price and the agreement to the terms are required; the server
-- adds the terms version, the time of agreement and the fee (values sent by the browser are replaced).
create or replace function public.submit_contact(p_kind text, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  clean jsonb;
  price numeric;
  s public.market_settings;
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad_form'; end if;
  select coalesce(jsonb_object_agg(left(key, 40), left(trim(value #>> '{}'), 2000)), '{}'::jsonb)
    into clean
    from jsonb_each(p)
   where jsonb_typeof(value) in ('string', 'number', 'boolean') and trim(value #>> '{}') <> '' and key <> 'bot-field'
     and key not in ('terms_version', 'terms_accepted_at', 'fee_eur');
  if coalesce(clean ->> 'email', '') = '' and coalesce(clean ->> 'phone', '') = '' then raise exception 'contact_needed'; end if;
  if p_kind = 'sell' then
    if coalesce(clean ->> 'terms', '') <> 'yes' then raise exception 'terms_needed'; end if;
    begin
      price := replace(replace(clean ->> 'price', ' ', ''), ',', '.')::numeric;
    exception when others then price := null;
    end;
    if price is null or price < 0 or price > 100000000 then raise exception 'price_needed'; end if;
    select * into s from public.market_settings where id = 1;
    clean := clean || jsonb_build_object('price', trim_scale(price)::text, 'terms_version', s.terms_version,
      'terms_accepted_at', to_char(now() at time zone 'Europe/Brussels', 'YYYY-MM-DD HH24:MI:SS') || ' Brussels',
      'fee_eur', trim_scale(public.market_fee(price))::text,
      'featured_fee_eur', case when clean ->> 'boost' = 'yes' then trim_scale(s.featured_fee)::text end);
  end if;
  if (select count(*) from public.contact_messages where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'busy';
  end if;
  insert into public.contact_messages (kind, data) values (p_kind, jsonb_strip_nulls(clean));
end $$;

-- Ads: + Featured boost date and the private fee fields. An ad whose fee is not paid cannot be active.
create or replace function public.admin_save_ad(p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := p_id;
  st public.ad_status := coalesce((p ->> 'status')::public.ad_status, 'active');
  price numeric := nullif(trim(coalesce(p ->> 'price_eur', '')), '')::numeric;
  fee numeric := nullif(trim(coalesce(p ->> 'fee_eur', '')), '')::numeric;
  paid boolean := coalesce((p ->> 'fee_paid')::boolean, false);
  feat date := nullif(trim(coalesce(p ->> 'featured_until', '')), '')::date;
  accepted timestamptz := nullif(trim(coalesce(p ->> 'terms_accepted_at', '')), '')::timestamptz;
begin
  perform public.assert_admin();
  if st = 'active' and coalesce(fee, 0) > 0 and not paid then raise exception 'fee_unpaid'; end if;
  if v_id is null then
    insert into public.ads (title, category, city, price_eur, description, status, sold_at, featured_until)
    values (trim(p ->> 'title'), (p ->> 'category')::public.ad_category, trim(p ->> 'city'), price,
            coalesce(p ->> 'description', ''), st, case when st = 'sold' then now() end, feat)
    returning id into v_id;
    update public.ads
       set slug = v_id::text || coalesce('-' || nullif(left(public.slugify(p ->> 'title'), 60), ''), '')
     where id = v_id;
  else
    update public.ads set
      title = trim(p ->> 'title'),
      category = (p ->> 'category')::public.ad_category,
      city = trim(p ->> 'city'),
      price_eur = price,
      description = coalesce(p ->> 'description', ''),
      sold_at = case when st = 'sold' then coalesce(sold_at, now()) else null end,
      status = st,
      featured_until = feat
    where id = v_id;
    if not found then raise exception 'ad_not_found'; end if;
  end if;

  insert into public.ads_private (ad_id, commission, seller_name, seller_phone, notes, fee_eur, fee_paid, terms_accepted_at)
  values (v_id, nullif(trim(p ->> 'commission'), ''), nullif(trim(p ->> 'seller_name'), ''),
          nullif(trim(p ->> 'seller_phone'), ''), nullif(trim(p ->> 'notes'), ''), fee, paid, accepted)
  on conflict (ad_id) do update set
    commission = excluded.commission, seller_name = excluded.seller_name,
    seller_phone = excluded.seller_phone, notes = excluded.notes,
    fee_eur = excluded.fee_eur, fee_paid = excluded.fee_paid, terms_accepted_at = excluded.terms_accepted_at;
  return v_id;
end $$;

create or replace function public.admin_set_ad_status(p_id bigint, p_status public.ad_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if p_status = 'active' and exists (select 1 from public.ads_private
       where ad_id = p_id and coalesce(fee_eur, 0) > 0 and not fee_paid) then
    raise exception 'fee_unpaid';
  end if;
  update public.ads
     set status = p_status,
         sold_at = case when p_status = 'sold' then coalesce(sold_at, now()) else null end
   where id = p_id;
end $$;

revoke execute on function public.market_fee(numeric), public.admin_save_market_settings(jsonb),
  public.submit_contact(text, jsonb), public.admin_save_ad(bigint, jsonb), public.admin_set_ad_status(bigint, public.ad_status)
  from public, anon, authenticated;
grant execute on function public.market_fee(numeric), public.submit_contact(text, jsonb) to anon, authenticated;
grant execute on function public.admin_save_market_settings(jsonb), public.admin_save_ad(bigint, jsonb),
  public.admin_set_ad_status(bigint, public.ad_status) to authenticated;
