-- Dalilak – 0014: move off Netlify (site on GitHub Pages, jobs on GitHub Actions).
-- 1) Contact forms (add shop, report, advertise, sell, ad interest) are stored here instead of Netlify Forms.
--    Visitors can only send (submit_contact); only the admin reads them. The scheduled GitHub job emails
--    each new message to Yousef once (claim_contact_messages, service_role).
-- 2) The admin's "send me a test reminder" button queues a request; the scheduled GitHub job sends it.
-- Run once in the Supabase SQL editor.

create table public.contact_messages (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('add-shop', 'report', 'advertise', 'sell', 'ad-interest')),
  data       jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) <= 6000),
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  handled    boolean not null default false
);
create index contact_messages_new_idx on public.contact_messages (created_at) where emailed_at is null;

revoke all on public.contact_messages from anon, authenticated;
grant select on public.contact_messages to authenticated;   -- admin only (RLS)
alter table public.contact_messages enable row level security;
create policy contact_messages_admin on public.contact_messages for select to authenticated
  using (public.is_admin());

-- Visitor form. Only text values, at most 2000 characters each; needs an email or a phone.
-- Simple flood guard: at most 40 messages in 10 minutes for the whole site.
create or replace function public.submit_contact(p_kind text, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  clean jsonb;
begin
  if jsonb_typeof(p) is distinct from 'object' then raise exception 'bad_form'; end if;
  select coalesce(jsonb_object_agg(left(key, 40), left(trim(value #>> '{}'), 2000)), '{}'::jsonb)
    into clean
    from jsonb_each(p)
   where jsonb_typeof(value) in ('string', 'number', 'boolean') and trim(value #>> '{}') <> '' and key <> 'bot-field';
  if coalesce(clean ->> 'email', '') = '' and coalesce(clean ->> 'phone', '') = '' then raise exception 'contact_needed'; end if;
  if (select count(*) from public.contact_messages where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'busy';
  end if;
  insert into public.contact_messages (kind, data) values (p_kind, clean);
end $$;

create or replace function public.admin_set_message_handled(p_id bigint, p_handled boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  update public.contact_messages set handled = p_handled where id = p_id;
  if not found then raise exception 'message_not_found'; end if;
end $$;

-- Scheduled job: reserve the messages not emailed yet (each one is returned once, even if two runs overlap).
create or replace function public.claim_contact_messages(p_limit int default 50)
returns setof public.contact_messages language sql security definer set search_path = '' as $$
  update public.contact_messages m set emailed_at = now()
   where m.id in (select id from public.contact_messages where emailed_at is null order by id limit p_limit for update skip locked)
  returning m.*
$$;

-- If sending failed, put the message back in the queue.
create or replace function public.unclaim_contact_message(p_id bigint)
returns void language sql security definer set search_path = '' as $$
  update public.contact_messages set emailed_at = null where id = p_id
$$;

-- Test reminder requests from the admin panel.
create table public.test_reminder_requests (
  id           bigint generated always as identity primary key,
  listing_id   bigint not null references public.listings on delete cascade,
  requested_at timestamptz not null default now(),
  done_at      timestamptz
);
revoke all on public.test_reminder_requests from anon, authenticated;
alter table public.test_reminder_requests enable row level security;

create or replace function public.admin_request_test_reminder(p_listing_id bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if not exists (select 1 from public.listings where id = p_listing_id) then raise exception 'listing_not_found'; end if;
  -- one pending request per place is enough
  if not exists (select 1 from public.test_reminder_requests where listing_id = p_listing_id and done_at is null) then
    insert into public.test_reminder_requests (listing_id) values (p_listing_id);
  end if;
end $$;

create or replace function public.claim_test_reminder_requests()
returns setof public.test_reminder_requests language sql security definer set search_path = '' as $$
  update public.test_reminder_requests r set done_at = now()
   where r.id in (select id from public.test_reminder_requests where done_at is null order by id limit 20 for update skip locked)
  returning r.*
$$;

revoke execute on function public.submit_contact(text, jsonb), public.admin_set_message_handled(bigint, boolean),
  public.claim_contact_messages(int), public.unclaim_contact_message(bigint),
  public.admin_request_test_reminder(bigint), public.claim_test_reminder_requests()
  from public, anon, authenticated;
grant execute on function public.submit_contact(text, jsonb) to anon, authenticated;
grant execute on function public.admin_set_message_handled(bigint, boolean), public.admin_request_test_reminder(bigint) to authenticated;
grant execute on function public.claim_contact_messages(int), public.unclaim_contact_message(bigint),
  public.claim_test_reminder_requests() to service_role;
