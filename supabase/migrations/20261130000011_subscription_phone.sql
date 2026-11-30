-- Dalilak – 0011 subscriptions: owner phone as an alternative to email.
-- Owners with an email get the reminder automatically (as before). Owners with only a phone are
-- listed for Yousef (daily email + admin panel) and he sends the ready-made message by WhatsApp/SMS
-- with one tap (free; automatic SMS would need a paid provider). Run once in the Supabase SQL editor.

alter table public.listing_billing
  add column if not exists owner_phone text
  check (owner_phone is null or owner_phone ~ '^[0-9+ ()./-]{6,25}$');

alter table public.reminder_log
  add column if not exists channel text not null default 'email'
  check (channel in ('email', 'whatsapp'));

-- Save: same as before, plus owner_phone.
create or replace function public.admin_save_subscription(p_listing_id bigint, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old public.listing_billing;
  v_start date := (p ->> 'starts_on')::date;
  v_end   date := (p ->> 'ends_on')::date;
  v_period date;
begin
  perform public.assert_admin();
  if v_start is null or v_end is null then raise exception 'dates_required'; end if;
  if v_end < v_start then raise exception 'end_before_start'; end if;
  select * into old from public.listing_billing where listing_id = p_listing_id;
  v_period := case when old.listing_id is null or old.period_start < v_start or old.period_start > v_end
                   then v_start else old.period_start end;
  insert into public.listing_billing (listing_id, owner_email, owner_phone, email_lang, starts_on, period_start, ends_on)
  values (p_listing_id, nullif(trim(p ->> 'owner_email'), ''), nullif(trim(p ->> 'owner_phone'), ''),
          coalesce(nullif(p ->> 'email_lang', ''), 'ar'), v_start, v_period, v_end)
  on conflict (listing_id) do update set
    owner_email = excluded.owner_email, owner_phone = excluded.owner_phone, email_lang = excluded.email_lang,
    starts_on = excluded.starts_on, period_start = excluded.period_start, ends_on = excluded.ends_on;
  perform public.apply_billing(p_listing_id, v_end);
  insert into public.subscription_log (listing_id, action, old_ends_on, new_ends_on)
  values (p_listing_id, case when old.listing_id is null then 'start' else 'update' end, old.ends_on, v_end);
end $$;

-- Due reminders now include owners with only a phone (the return type changes, so drop first).
drop function if exists public.reminders_due();
create function public.reminders_due()
returns table (listing_id bigint, name text, slug text, owner_email text, owner_phone text, email_lang text,
               period_start date, ends_on date, days_left int)
language sql stable set search_path = '' as $$
  select b.listing_id, l.name, l.slug, b.owner_email, b.owner_phone, b.email_lang, b.period_start, b.ends_on,
         (b.ends_on - public.today_brussels())::int
    from public.listing_billing b
    join public.listings l on l.id = b.listing_id
   where (b.owner_email is not null or b.owner_phone is not null)
     and l.status = 'active'
     and b.ends_on between public.today_brussels() and public.today_brussels() + 7
     and not exists (select 1 from public.reminder_log r
                      where r.listing_id = b.listing_id and r.period_end = b.ends_on
                        and r.kind = 'reminder' and r.status in ('sending', 'sent'))
$$;
revoke execute on function public.reminders_due() from public, anon, authenticated;
grant execute on function public.reminders_due() to service_role;

-- The admin sent the reminder by WhatsApp/SMS: log it for the current period (once; returns false if
-- a reminder for this period was already recorded).
create or replace function public.admin_mark_whatsapp_reminder(p_listing_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  b public.listing_billing;
  new_id bigint;
begin
  perform public.assert_admin();
  select * into b from public.listing_billing where listing_id = p_listing_id;
  if not found then raise exception 'no_subscription'; end if;
  if b.owner_phone is null then raise exception 'no_phone'; end if;
  insert into public.reminder_log (listing_id, kind, channel, period_end, to_email, status, sent_at)
  values (p_listing_id, 'reminder', 'whatsapp', b.ends_on, b.owner_phone, 'sent', now())
  on conflict do nothing
  returning id into new_id;
  return new_id is not null;
end $$;
revoke execute on function public.admin_mark_whatsapp_reminder(bigint) from public, anon;
grant execute on function public.admin_mark_whatsapp_reminder(bigint) to authenticated;
