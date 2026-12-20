-- Dalilak – 0025: verified reviews only (decision by Yousef, 20 Dec 2026).
-- A customer can rate a shop only after a real visit proven by a QR code: a booking the shop checked in (or marked
-- done), or a coupon the shop redeemed. The customer types (or opens a link with) that code; the server finds the
-- visit, so nobody can review a shop they did not visit. One review per visit, within 60 days. Every review waits
-- for Yousef's approval (/admin/reviews) before it is public. No visitor accounts needed.
-- Run once in the Supabase SQL editor (safe to run again).

create table if not exists public.verified_reviews (
  id          bigint generated always as identity primary key,
  listing_id  bigint not null references public.listings on delete cascade,
  proof_kind  text not null check (proof_kind in ('booking', 'coupon')),
  proof_ref   text not null unique,                         -- 'B:<booking id>' or 'C:<offer id>:<code>': one review per visit
  visited_on  date not null,
  stars       smallint not null check (stars between 1 and 5),
  body        text check (char_length(body) <= 1000),
  author_name text check (char_length(author_name) <= 40),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now()
);
create index if not exists verified_reviews_listing_idx on public.verified_reviews (listing_id, status);

revoke all on public.verified_reviews from anon, authenticated;
grant select (id, listing_id, proof_kind, visited_on, stars, body, author_name, status, created_at) on public.verified_reviews to anon, authenticated;
grant select (proof_ref) on public.verified_reviews to authenticated;   -- admin only in practice (RLS below)
alter table public.verified_reviews enable row level security;
drop policy if exists verified_reviews_select on public.verified_reviews;
create policy verified_reviews_select on public.verified_reviews for select
  using ((status = 'approved' and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'active')) or public.is_admin());

-- The customer sends the code of the visit: «DALILAK-B-XXXXXX» (booking), «DALILAK-<offer>-XXXXXX» (coupon), or the
-- 6 characters of a booking. Returns {"listing": name, "slug": …}. Errors: bad_code, bad_stars, not_found,
-- not_visited, too_old, already_reviewed.
create or replace function public.submit_verified_review(p_code text, p_stars int, p_body text, p_name text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_raw   text := upper(trim(coalesce(p_code, '')));
  v_m     text[];
  v_kind  text;
  v_ref   text;
  v_lid   bigint;
  v_day   timestamptz;
  b       public.bookings;
  l       public.listings;
begin
  if p_stars is null or p_stars not between 1 and 5 then raise exception 'bad_stars'; end if;
  if char_length(coalesce(p_body, '')) > 1000 or char_length(coalesce(p_name, '')) > 40 then raise exception 'too_long'; end if;
  v_raw := regexp_replace(v_raw, '\s', '', 'g');
  if v_raw ~ '^(DALILAK-B-)?[A-Z0-9]{6}$' then
    v_kind := 'booking';
    -- the newest visit with this code that was checked in or marked done
    select * into b from public.bookings
     where checkin_code = right(v_raw, 6)
     order by (checked_in_at is not null or status = 'done') desc, created_at desc limit 1;
    if not found then raise exception 'not_found'; end if;
    if b.checked_in_at is null and b.status <> 'done' then raise exception 'not_visited'; end if;
    v_lid := b.listing_id;
    v_day := coalesce(b.checked_in_at, b.day::timestamptz);
    v_ref := 'B:' || b.id;
  elsif v_raw ~ '^DALILAK-[0-9]+-[A-Z0-9]{6}$' then
    v_kind := 'coupon';
    v_m := regexp_match(v_raw, '^DALILAK-([0-9]+)-([A-Z0-9]{6})$');
    select o.listing_id, r.redeemed_at into v_lid, v_day
      from public.coupon_redemptions r join public.offers o on o.id = r.offer_id
     where r.offer_id = v_m[1]::bigint and r.code = v_m[2];
    if not found then raise exception 'not_found'; end if;
    v_ref := 'C:' || v_m[1] || ':' || v_m[2];
  else
    raise exception 'bad_code';
  end if;
  if v_day < now() - interval '60 days' then raise exception 'too_old'; end if;
  select * into l from public.listings where id = v_lid and status = 'active';
  if not found then raise exception 'not_found'; end if;
  insert into public.verified_reviews (listing_id, proof_kind, proof_ref, visited_on, stars, body, author_name)
  values (v_lid, v_kind, v_ref, (v_day at time zone 'Europe/Brussels')::date, p_stars,
          nullif(trim(p_body), ''), nullif(trim(p_name), ''))
  on conflict (proof_ref) do nothing;
  if not found then raise exception 'already_reviewed'; end if;
  return jsonb_build_object('listing', l.name, 'slug', l.slug);
end $$;

create or replace function public.admin_set_verified_review(p_id bigint, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if p_status not in ('pending', 'approved', 'rejected') then raise exception 'bad_status'; end if;
  update public.verified_reviews set status = p_status where id = p_id;
  if not found then raise exception 'review_not_found'; end if;
end $$;

create or replace function public.admin_delete_verified_review(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.verified_reviews where id = p_id;
  if not found then raise exception 'review_not_found'; end if;
end $$;

revoke execute on function public.submit_verified_review(text, int, text, text), public.admin_set_verified_review(bigint, text),
  public.admin_delete_verified_review(bigint) from public, anon, authenticated;
grant execute on function public.submit_verified_review(text, int, text, text) to anon, authenticated;
grant execute on function public.admin_set_verified_review(bigint, text), public.admin_delete_verified_review(bigint) to authenticated;
