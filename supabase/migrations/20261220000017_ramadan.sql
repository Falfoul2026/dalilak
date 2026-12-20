-- Dalilak – 0017: Ramadan. Offers of any shop (restaurants, sweets, clothes, groceries…) can be marked as
-- Ramadan offers («عروض رمضان»): they are listed on the Ramadan page too. Same rules as 0013 (admin-only writes; public only while running).
-- Run once in the Supabase SQL editor (safe to run again).

alter table public.offers add column if not exists is_ramadan boolean not null default false;

create or replace function public.admin_save_offer(p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := p_id;
begin
  perform public.assert_admin();
  if v_id is null then
    insert into public.offers (listing_id, title, discount_percent, description, starts_on, ends_on, is_active, is_ramadan)
    values ((p ->> 'listing_id')::bigint, trim(p ->> 'title'), (p ->> 'discount_percent')::int,
            nullif(trim(p ->> 'description'), ''), (p ->> 'starts_on')::date, (p ->> 'ends_on')::date,
            coalesce((p ->> 'is_active')::boolean, true), coalesce((p ->> 'is_ramadan')::boolean, false))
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
      is_ramadan = coalesce((p ->> 'is_ramadan')::boolean, is_ramadan)
    where id = v_id;
    if not found then raise exception 'offer_not_found'; end if;
  end if;
  return v_id;
end $$;

revoke execute on function public.admin_save_offer(bigint, jsonb) from public, anon, authenticated;
grant execute on function public.admin_save_offer(bigint, jsonb) to authenticated;
