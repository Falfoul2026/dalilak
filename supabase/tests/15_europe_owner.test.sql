-- Countries (0019), housing (0020), bookings, coupons and the shop dashboard (0021).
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

-- countries: Belgium active, the lists filter by country
set role anon;
select t_ok((select string_agg(code, ',' order by sort_order) from countries where is_active) = 'BE', 'only Belgium active');
select t_ok((select count(*) from search_listings(null, null, null, true, 100, 0, 'BE')) = (select count(*) from search_listings(null, null, null, true, 100, 0)), 'BE = all for now');
select t_ok((select count(*) from search_listings(null, null, null, true, 100, 0, 'NL')) = 0, 'no Dutch places yet');
select t_ok((select count(*) from top_rated(null, null, 50, 'NL')) = 0, 'top rated by country');
select t_ok((select count(*) from featured_listings(null, null, null, 20, 'BE')) >= 1, 'featured by country');
select t_ok((select count(*) from search_listings('falfoul')) >= 1, 'old call still works');
select t_err($$ insert into countries (code, name_ar, name_fr, name_nl, name_en, flag) values ('XX','x','x','x','x','x') $$, 'anon cannot add countries');
reset role;

-- housing categories
select t_ok('room'::ad_category is not null and 'flat'::ad_category is not null, 'room/flat ad categories');

-- set up: listing 1 subscribed, listing 2 not
update listings set is_premium = true, premium_until = null where id = 1;
update listings set is_premium = false where id = 2;

-- bookings are off by default
set role anon;
select t_err($$ select submit_booking(1, json_build_object('name','Ali','phone','0470000000','day',today_brussels()::text,'time','19:00','people',4)::jsonb) $$, 'booking off');
select t_err($$ select owner_get('x') $$, 'bad key');
select t_err($$ select * from owner_access $$, 'anon cannot read keys');
select t_err($$ select admin_owner_link(1) $$, 'anon cannot make links');
reset role;

-- admin makes the private links
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
create temp table keys as select admin_owner_link(1) as k1, admin_owner_link(2) as k2;
select t_ok(admin_has_owner_link(1), 'link exists');
reset role;
grant select on keys to anon;
select t_ok((select count(*) from owner_access where token_hash = (select k1 from keys)) = 0, 'only the hash is stored');

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select owner_get((select k1 from keys)) -> 'listing' ->> 'id') = '1', 'owner sees own shop');
select t_err($$ select owner_get((select k2 from keys)) $$, 'not subscribed: no dashboard');
select owner_save((select k1 from keys), json_build_object('phone', '0471111111', 'website', 'https://example.com',
  'hours', json_build_object('mon', json_build_array(json_build_array('10:00','22:00'))), 'temp_closed', false, 'booking_mode', 'table', 'accept_booking_terms', true)::jsonb);
select t_err($$ select owner_save((select k1 from keys), '{"website":"javascript:alert(1)"}') $$, 'website checked');
select t_err($$ select owner_save((select k1 from keys), '{"booking_mode":"party"}') $$, 'booking mode checked');
select t_ok((select phone = '0471111111' and booking_mode = 'table' and hours ? 'mon' from listings where id = 1), 'owner saved info');

-- a customer books a table
select submit_booking(1, json_build_object('name','Ali','phone','0470000000','day',(today_brussels() + 1)::text,'time','19:00','people',4,'note','عيد ميلاد')::jsonb);
select t_err($$ select submit_booking(1, json_build_object('name','Ali','phone','0470000000','day',(today_brussels() - 1)::text,'time','19:00')::jsonb) $$, 'no booking in the past');
select t_err($$ select submit_booking(2, json_build_object('name','Ali','phone','0470000000','day',today_brussels()::text,'time','19:00')::jsonb) $$, 'not subscribed: no booking');
select t_err($$ select * from bookings $$, 'anon cannot read bookings');
select t_ok(jsonb_array_length(owner_get((select k1 from keys)) -> 'bookings') = 1, 'owner sees the booking');
select owner_set_booking((select k1 from keys), ((owner_get((select k1 from keys)) -> 'bookings' -> 0 ->> 'id')::bigint), 'confirmed');
select t_err($$ select owner_set_booking((select k1 from keys), 1, 'maybe') $$, 'status checked');

-- offers with a coupon
create temp table o as select owner_save_offer((select k1 from keys), null, json_build_object('title','قهوة مجاناً','discount_percent',100,
  'starts_on', today_brussels()::text, 'ends_on', (today_brussels() + 5)::text, 'has_coupon', true)::jsonb) as id;
select t_ok((select owner_redeem_coupon((select k1 from keys), (select id from o), 'ab12cd')) = 'ok', 'coupon accepted');
select t_ok((select owner_redeem_coupon((select k1 from keys), (select id from o), 'AB12CD')) = 'already_used', 'coupon only once');
select t_ok((select owner_redeem_coupon((select k1 from keys), (select id from o), 'x')) = 'bad_code', 'code format');
select t_ok((select count(*) from offers where id = (select id from o) and has_coupon) = 1, 'public sees the running coupon offer');
select t_err($$ select owner_save_offer((select k1 from keys), (select id from offers where listing_id <> 1 limit 1), '{"title":"x"}') $$, 'cannot edit other shops offers');
reset role;
select t_ok((select count(*) from coupon_redemptions) = 1, 'one redemption stored');

-- subscription ends: the link stops working
update listings set premium_until = now() - interval '1 day' where id = 1;
set role anon;
select t_err($$ select owner_get((select k1 from keys)) $$, 'expired subscription: no dashboard');
reset role;
update listings set premium_until = null where id = 1;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_revoke_owner_link(1);
reset role;
set role anon;
select t_err($$ select owner_get((select k1 from keys)) $$, 'revoked link');
reset role;
update listings set booking_mode = 'off', hours = '{}', temp_closed = false where id = 1;

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 15_europe_owner'
