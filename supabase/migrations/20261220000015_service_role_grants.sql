-- Dalilak – 0015: the daily reminders job failed with
--   "reminders_due: permission denied for table listing_billing".
-- reminders_due() and place_stats() are security invoker, and the live Supabase project gives
-- service_role no privileges on our tables (only RLS bypass). Grant the scheduled job (service_role)
-- read access to exactly the tables it reads; nothing for anon/authenticated changes.
-- Run once in the Supabase SQL editor (safe to run again).

grant usage on schema public to service_role;
grant select on public.listings, public.listing_billing, public.reminder_log, public.listing_events
  to service_role;
