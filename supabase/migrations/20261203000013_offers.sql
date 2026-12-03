-- Dalilak – 0013 offers & discounts («عروض وخصومات»).
-- Offers are created only by the admin, each one for a shop in `listings`: title, discount %,
-- optional conditions, start/end dates and an on/off switch. An offer is public only while it is
-- active, its shop is active and today (Brussels) is between its start and end dates, so it appears
-- on its start day and disappears by itself after its end day.
-- No booking, QR codes or payments yet. Later tables (bookings, check-ins) will reference offers(id),
-- so nothing here needs to change for them.
-- Run once in the Supabase SQL editor on the existing project.

create table public.offers (
  id               bigint generated always as identity primary key,
  listing_id       bigint not null references public.listings on delete cascade,
  title            text not null check (char_length(title) between 2 and 120),
  discount_percent int  not null check (discount_percent between 1 and 100),
  description      text check (char_length(description) <= 1000),   -- conditions, optional
  starts_on        date not null,
  ends_on          date not null,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index offers_listing_idx on public.offers (listing_id);
create index offers_ends_idx on public.offers (ends_on);
create trigger offers_touch before update on public.offers for each row execute function public.touch_updated_at();

revoke all on public.offers from anon, authenticated;
grant select on public.offers to anon, authenticated;

alter table public.offers enable row level security;

create policy offers_select on public.offers for select
  using (
    (is_active
     and starts_on <= public.today_brussels()
     and ends_on >= public.today_brussels()
     and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'active'))
    or public.is_admin()
  );

-- Create (p_id null) or update an offer. Returns the id.
create or replace function public.admin_save_offer(p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := p_id;
begin
  perform public.assert_admin();
  if v_id is null then
    insert into public.offers (listing_id, title, discount_percent, description, starts_on, ends_on, is_active)
    values ((p ->> 'listing_id')::bigint, trim(p ->> 'title'), (p ->> 'discount_percent')::int,
            nullif(trim(p ->> 'description'), ''), (p ->> 'starts_on')::date, (p ->> 'ends_on')::date,
            coalesce((p ->> 'is_active')::boolean, true))
    returning id into v_id;
  else
    update public.offers set
      listing_id = (p ->> 'listing_id')::bigint,
      title = trim(p ->> 'title'),
      discount_percent = (p ->> 'discount_percent')::int,
      description = nullif(trim(p ->> 'description'), ''),
      starts_on = (p ->> 'starts_on')::date,
      ends_on = (p ->> 'ends_on')::date,
      is_active = coalesce((p ->> 'is_active')::boolean, is_active)
    where id = v_id;
    if not found then raise exception 'offer_not_found'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.admin_delete_offer(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.offers where id = p_id;
  if not found then raise exception 'offer_not_found'; end if;
end $$;

revoke execute on function public.admin_save_offer(bigint, jsonb), public.admin_delete_offer(bigint)
  from public, anon, authenticated;
grant execute on function public.admin_save_offer(bigint, jsonb), public.admin_delete_offer(bigint)
  to authenticated;
