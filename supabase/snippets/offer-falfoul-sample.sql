-- Sample offer: M et Mme Falfoul (listing id 1), 20 % off, from today for 30 days.
-- Needs migration 20261203000013_offers.sql first. Supabase → SQL Editor → paste → Run.
-- Safe to run more than once: it adds nothing if this sample offer already exists.
-- (The same can be done by hand in /admin/offers → «إضافة عرض».)
insert into public.offers (listing_id, title, discount_percent, description, starts_on, ends_on, is_active)
select 1, 'خصم 20% لزباين دليلك', 20, 'اذكر إنك جاي من دليلك قبل الدفع.',
       public.today_brussels(), public.today_brussels() + 30, true
 where exists (select 1 from public.listings where id = 1)
   and not exists (select 1 from public.offers where listing_id = 1 and title = 'خصم 20% لزباين دليلك');

select id, title, discount_percent, starts_on, ends_on, is_active from public.offers where listing_id = 1;
