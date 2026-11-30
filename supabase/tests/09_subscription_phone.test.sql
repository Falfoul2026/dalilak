-- Owner phone instead of email (0011).
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
create or replace function public.t_err(stmt text, msg text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then return; end;
  raise exception 'TEST FAILED (should have failed): %', msg;
end $$;
grant execute on function public.t_ok(boolean, text), public.t_err(text, text) to anon, authenticated, service_role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
-- phone only, ends in 5 days
select admin_save_subscription(20, json_build_object('owner_phone', '0476 12 34 56', 'email_lang', 'ar',
  'starts_on', (today_brussels() - 25)::text, 'ends_on', (today_brussels() + 5)::text)::jsonb);
-- both email and phone, ends in 3 days
select admin_save_subscription(21, json_build_object('owner_email', 'both@shop.be', 'owner_phone', '+32 470 00 00 00',
  'email_lang', 'fr', 'starts_on', (today_brussels() - 27)::text, 'ends_on', (today_brussels() + 3)::text)::jsonb);
-- neither: allowed to save, never due
select admin_save_subscription(22, json_build_object('starts_on', (today_brussels() - 25)::text, 'ends_on', (today_brussels() + 2)::text)::jsonb);
select t_err($$ select admin_save_subscription(23, '{"owner_phone":"call me maybe","starts_on":"2026-12-01","ends_on":"2026-12-10"}') $$, 'bad phone rejected');
select t_ok((select owner_phone = '0476 12 34 56' and owner_email is null from listing_billing where listing_id = 20), 'phone saved');
-- editing keeps working with the new field
select admin_save_subscription(20, json_build_object('owner_phone', '0476 12 34 56', 'email_lang', 'nl',
  'starts_on', (today_brussels() - 25)::text, 'ends_on', (today_brussels() + 5)::text)::jsonb);
select t_ok((select email_lang = 'nl' from listing_billing where listing_id = 20), 'edit with phone');
reset role;

set role service_role;
select t_ok((select owner_phone is not null and owner_email is null from reminders_due() where listing_id = 20), 'phone-only place is due');
select t_ok(exists (select 1 from reminders_due() where listing_id = 21 and owner_email = 'both@shop.be'), 'email+phone place is due');
select t_ok(not exists (select 1 from reminders_due() where listing_id = 22), 'no contact: never due');
reset role;

-- non-admin cannot mark
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_err($$ select admin_mark_whatsapp_reminder(20) $$, 'user cannot mark');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t_ok(admin_mark_whatsapp_reminder(20), 'marked as sent by WhatsApp');
select t_ok(not admin_mark_whatsapp_reminder(20), 'second mark refused (never twice)');
select t_err($$ select admin_mark_whatsapp_reminder(22) $$, 'no phone: cannot mark');
select t_ok((select channel = 'whatsapp' and status = 'sent' and to_email = '0476 12 34 56' and period_end = today_brussels() + 5
             from reminder_log where listing_id = 20 and kind = 'reminder'), 'logged with channel');
reset role;

set role service_role;
select t_ok(not exists (select 1 from reminders_due() where listing_id = 20), 'not due after WhatsApp reminder');
reset role;

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 09_subscription_phone'
