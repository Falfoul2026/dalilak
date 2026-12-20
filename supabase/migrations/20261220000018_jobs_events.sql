-- Dalilak – 0018: jobs («وظائف») and events («فعاليات»), both added only by the admin. Events can be marked as
-- Ramadan iftars/invitations («عزومات رمضان»), listed on the Ramadan page.
-- Job seekers apply through a form that reaches Yousef (contact_messages kind 'job-apply'), never the employer
-- directly. A job is public while active and today (Brussels) is between starts_on and ends_on;
-- an event is public while active and not over (today <= ends_on).
-- Run once in the Supabase SQL editor (safe to run again).

create table if not exists public.posts (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('job', 'event')),
  title       text not null check (char_length(title) between 2 and 140),
  city        text not null check (char_length(city) between 1 and 80),
  description text not null default '' check (char_length(description) <= 3000),
  employer    text check (char_length(employer) <= 120),      -- job: shown business name
  place       text check (char_length(place) <= 200),         -- event: address / hall
  time_text   text check (char_length(time_text) <= 60),      -- event: "19:00", "من 14 لـ 18"
  link_url    text check (link_url ~ '^https://' and char_length(link_url) <= 500),
  listing_id  bigint references public.listings on delete set null,
  starts_on   date not null,                                  -- job: published from / event: first day
  ends_on     date not null,                                  -- job: shown until / event: last day
  is_active   boolean not null default true,
  is_ramadan  boolean not null default false,                 -- event: Ramadan iftar / invitation («عزومات رمضان»)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index if not exists posts_kind_idx on public.posts (kind, starts_on);
drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();

revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon, authenticated;
alter table public.posts enable row level security;
drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select
  using (public.is_admin() or (is_active and ends_on >= public.today_brussels()
         and (kind = 'event' or starts_on <= public.today_brussels())));

create or replace function public.admin_save_post(p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := p_id;
begin
  perform public.assert_admin();
  if v_id is null then
    insert into public.posts (kind, title, city, description, employer, place, time_text, link_url, listing_id, starts_on, ends_on, is_active, is_ramadan)
    values (p ->> 'kind', trim(p ->> 'title'), trim(p ->> 'city'), coalesce(trim(p ->> 'description'), ''),
            nullif(trim(p ->> 'employer'), ''), nullif(trim(p ->> 'place'), ''), nullif(trim(p ->> 'time_text'), ''),
            nullif(trim(p ->> 'link_url'), ''), nullif(p ->> 'listing_id', '')::bigint,
            (p ->> 'starts_on')::date, (p ->> 'ends_on')::date, coalesce((p ->> 'is_active')::boolean, true),
            coalesce((p ->> 'is_ramadan')::boolean, false))
    returning id into v_id;
  else
    update public.posts set
      title = trim(p ->> 'title'), city = trim(p ->> 'city'), description = coalesce(trim(p ->> 'description'), ''),
      employer = nullif(trim(p ->> 'employer'), ''), place = nullif(trim(p ->> 'place'), ''),
      time_text = nullif(trim(p ->> 'time_text'), ''), link_url = nullif(trim(p ->> 'link_url'), ''),
      listing_id = nullif(p ->> 'listing_id', '')::bigint,
      starts_on = (p ->> 'starts_on')::date, ends_on = (p ->> 'ends_on')::date,
      is_active = coalesce((p ->> 'is_active')::boolean, is_active),
      is_ramadan = coalesce((p ->> 'is_ramadan')::boolean, is_ramadan)
    where id = v_id;
    if not found then raise exception 'post_not_found'; end if;
  end if;
  return v_id;
end $$;

create or replace function public.admin_delete_post(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.posts where id = p_id;
  if not found then raise exception 'post_not_found'; end if;
end $$;

revoke execute on function public.admin_save_post(bigint, jsonb), public.admin_delete_post(bigint) from public, anon, authenticated;
grant execute on function public.admin_save_post(bigint, jsonb), public.admin_delete_post(bigint) to authenticated;

-- Job applications go through the contact form (to Yousef).
alter table public.contact_messages drop constraint if exists contact_messages_kind_check;
alter table public.contact_messages add constraint contact_messages_kind_check
  check (kind in ('add-shop', 'report', 'advertise', 'sell', 'ad-interest', 'job-apply'));
