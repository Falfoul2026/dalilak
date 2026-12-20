-- Booking check-in and per-person fee (0023): code per booking, shop checks it in once, monthly invoice.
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

delete from bookings;
update listings set is_premium = true, premium_until = null, booking_mode = 'off', booking_terms_accepted_at = null, temp_closed = false where id = 1;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
create temp table k as select admin_owner_link(1) as key;
reset role;
grant select on k to anon;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_err($$ select owner_save((select key from k), '{"booking_mode":"table"}') $$, 'booking needs the booking terms');
select owner_save((select key from k), '{"booking_mode":"table","accept_booking_terms":true}');
select t_ok((owner_get((select key from k)) -> 'listing' ->> 'booking_terms_accepted_at') is not null, 'terms time stored');
create temp table b1 as select submit_booking(1, json_build_object('name','Ali','phone','0470000000','day',today_brussels()::text,'time','19:00','people',4)::jsonb) as r;
create temp table b2 as select submit_booking(1, json_build_object('name','Sara','phone','0470000001','day',today_brussels()::text,'time','20:00','people',2)::jsonb) as r;
create temp table b3 as select submit_booking(1, json_build_object('name','Omar','phone','0470000002','day',today_brussels()::text,'time','21:00','people',3)::jsonb) as r;
select t_ok((select r ->> 'code' ~ '^[A-HJ-NP-Z2-9]{6}$' from b1), 'customer gets a check-in code');
select t_ok((select owner_checkin((select key from k), 'DALILAK-B-' || (select r ->> 'code' from b1), 3) ->> 'result') = 'ok', 'shop checks in (QR text)');
select t_ok((select owner_checkin((select key from k), lower((select r ->> 'code' from b1))) ->> 'result') = 'already', 'only once');
select t_ok((select owner_checkin((select key from k), 'ZZZZZZ') ->> 'result') = 'not_found', 'unknown code');
select owner_set_booking((select key from k), (select (r ->> 'id')::bigint from b2), 'done');
select owner_set_booking((select key from k), (select (r ->> 'id')::bigint from b3), 'cancelled');
select t_ok((select owner_checkin((select key from k), (select r ->> 'code' from b3)) ->> 'result') = 'cancelled', 'cancelled booking');
select t_ok((owner_get((select key from k)) -> 'booking_fee' ->> 'month_people') = '5', 'fee: 3 checked in + 2 done');
select t_err($$ select admin_booking_invoice(today_brussels()) $$, 'anon cannot see invoices');
reset role;
update listings set temp_closed = true where id = 1;
set role anon;
select t_err($$ select submit_booking(1, json_build_object('name','Ali','phone','0470000000','day',today_brussels()::text,'time','19:00','people',4)::jsonb) $$, 'closed shop: no booking');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t_ok((select people = 5 and amount = 5 and bookings = 2 from admin_booking_invoice(today_brussels()) where listing_id = 1), 'monthly invoice');
select admin_save_market_settings('{"booking_fee_per_person":"1.5"}');
select t_ok((select amount = 7.5 from admin_booking_invoice(today_brussels()) where listing_id = 1), 'fee is a setting');
select admin_save_market_settings('{"booking_fee_per_person":"1"}');
select admin_revoke_owner_link(1);
reset role;
delete from bookings;
update listings set booking_mode = 'off', temp_closed = false where id = 1;

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 17_booking_checkin'
