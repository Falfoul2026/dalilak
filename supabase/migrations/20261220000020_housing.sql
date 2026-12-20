-- Dalilak – 0020: housing («سكن»): rooms and flats for rent, in the Buy & Sell ads (same rules as 0007:
-- added only by the admin, interested people contact Yousef, seller details stay in ads_private).
-- price_eur of a rental is the rent per month.
-- Run once in the Supabase SQL editor (safe to run again).

alter type public.ad_category add value if not exists 'room';
alter type public.ad_category add value if not exists 'flat';
