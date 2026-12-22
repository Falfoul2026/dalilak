-- Listing fees and terms (0022): fee by price, required agreement stored by the server, unpaid ads stay off.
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

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok(market_fee(0) = 0 and market_fee(499.99) = 0, 'under 500 free');
select t_ok(market_fee(500) = 10 and market_fee(999.99) = 10, '500-999 = 10');
select t_ok(market_fee(1000) = 35 and market_fee(99999) = 35, '1000-99999 = 35');
select t_ok(market_fee(100000) = 100 and market_fee(350000) = 100, '100000+ = 100');
select t_ok((select featured_fee = 15 and ad_video_fee = 150 and ad_week4_fee = 60 and ad_bundle_fee = 190 and sub_month_fee = 30 and sub_3month_fee = 75 from market_settings), 'settings readable');
select t_err($$ update market_settings set high_fee = 0 $$, 'anon cannot change fees');
select t_err($$ select admin_save_market_settings('{"high_fee":1}') $$, 'anon cannot save settings');
select t_err($$ select submit_contact('sell', '{"whatSell":"Car","price":"5000","phone":"0470"}') $$, 'terms required');
select t_err($$ select submit_contact('sell', '{"whatSell":"Car","terms":"yes","phone":"0470"}') $$, 'price required');
select t_err($$ select submit_contact('sell', '{"whatSell":"Car","price":"abc","terms":"yes","phone":"0470"}') $$, 'price must be a number');
select submit_contact('sell', '{"whatSell":"Toyota","price":"5 000","terms":"yes","boost":"yes","phone":"0470","fee_eur":"0","terms_version":"fake"}');
select submit_contact('sell', '{"whatSell":"Sofa","price":"120","terms":"yes","email":"a@b.c"}');
reset role;
select t_ok((select data ->> 'fee_eur' = '35' and data ->> 'terms_version' = '2026-12-20' and data ->> 'featured_fee_eur' = '15'
              and data ->> 'terms_accepted_at' like '20%Brussels' and data ->> 'price' = '5000'
             from contact_messages where kind = 'sell' and data ->> 'whatSell' = 'Toyota'), 'server stores fee, terms version and time');
select t_ok((select data ->> 'fee_eur' = '0' and not data ? 'featured_fee_eur' from contact_messages where data ->> 'whatSell' = 'Sofa'), 'cheap item free');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_save_market_settings('{"high_fee":"50"}');
select t_ok(market_fee(200000) = 50, 'admin changes fee');
select admin_save_market_settings('{"high_fee":"100"}');
select t_err($$ select admin_save_ad(null, '{"title":"BMW X5","category":"cars","city":"Gent","price_eur":"30000","fee_eur":"35","status":"active"}') $$, 'unpaid fee cannot go live');
select admin_save_ad(null, '{"title":"BMW X5","category":"cars","city":"Gent","price_eur":"30000","fee_eur":"35","status":"hidden"}');
select t_err($$ select admin_set_ad_status(id, 'active') from ads where title = 'BMW X5' $$, 'unpaid fee: status cannot be active');
insert into storage.objects (bucket_id, name) select 'ad-photos', id || '/a.webp' from ads where title = 'BMW X5';
select admin_add_ad_photo(id, id || '/a.webp') from ads where title = 'BMW X5';
select admin_save_ad(id, json_build_object('seller_type', 'owner', 'seller_name', 'Omar', 'title', 'BMW X5', 'category', 'cars', 'city', 'Gent', 'price_eur', '30000', 'fee_eur', '35',
  'fee_paid', true, 'status', 'active', 'featured_until', (today_brussels() + 14)::text, 'terms_accepted_at', '2026-12-20 10:00+01')::jsonb)
  from ads where title = 'BMW X5';
select t_ok((select a.status = 'active' and a.featured_until is not null and p.fee_paid and p.terms_accepted_at is not null
             from ads a join ads_private p on p.ad_id = a.id where a.title = 'BMW X5'), 'paid ad live and featured');
reset role;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select featured_until is not null from ads where title = 'BMW X5'), 'public sees featured date');
select t_err($$ select * from ads_private $$, 'fees stay private');
reset role;

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 16_listing_fees'
