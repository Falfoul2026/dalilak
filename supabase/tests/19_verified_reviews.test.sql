-- Verified reviews (0025): only after a real visit (checked-in booking or redeemed coupon), once, approved by the admin.
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
create or replace function public.t_err(stmt text, msg text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then return; end;
  raise exception 'TEST FAILED (should have failed): %', msg;
end $$;
grant execute on function public.t_ok(boolean, text), public.t_err(text, text) to anon, authenticated;

update listings set status = 'active', temp_closed = false where id = 1;
insert into bookings (listing_id, kind, name, phone, day, time_text, people, checkin_code, checked_in_at, status)
values (1, 'table', 'Ali', '0470000000', today_brussels(), '19:00', 2, 'RVWOK2', now(), 'done'),
       (1, 'table', 'Sara', '0470000001', today_brussels() + 1, '19:00', 2, 'RVWNO3', null, 'new'),
       (1, 'table', 'Old', '0470000002', today_brussels() - 90, '19:00', 2, 'RVWOLD', now() - interval '90 days', 'done');
insert into offers (listing_id, title, discount_percent, starts_on, ends_on, has_coupon)
values (1, 'Review coupon', 10, today_brussels() - 1, today_brussels() + 5, true);
insert into coupon_redemptions (offer_id, code) select id, 'CPN234' from offers where title = 'Review coupon';

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_err($$ insert into verified_reviews (listing_id, proof_kind, proof_ref, visited_on, stars, status) values (1, 'booking', 'x', current_date, 5, 'approved') $$, 'no direct insert');
select t_err($$ select submit_verified_review('DALILAK-B-ZZZZZZ', 5, 'fake', 'X') $$, 'unknown code');
select t_err($$ select submit_verified_review('RVWNO3', 5, 'not yet', 'X') $$, 'booking not visited yet');
select t_err($$ select submit_verified_review('RVWOLD', 5, 'old', 'X') $$, 'too old');
select t_err($$ select submit_verified_review('hello', 5, 'x', 'X') $$, 'bad code');
select t_err($$ select submit_verified_review('RVWOK2', 6, 'x', 'X') $$, 'stars 1-5');
select t_ok((select submit_verified_review('dalilak-b-rvwok2', 5, 'أطيب منسف!', 'أبو علي') ->> 'slug') is not null, 'visit reviewed');
select t_err($$ select submit_verified_review('RVWOK2', 1, 'again', 'X') $$, 'one review per visit');
select submit_verified_review('DALILAK-' || (select id from offers where title = 'Review coupon') || '-CPN234', 4, 'Good deal', 'Sara');
select t_err($$ select submit_verified_review('DALILAK-' || (select id from offers where title = 'Review coupon') || '-ZZZ999', 4, 'x', 'x') $$, 'coupon not redeemed');
select t_ok((select count(*) = 0 from verified_reviews), 'pending reviews are not public');
select t_err($$ select admin_set_verified_review(1, 'approved') $$, 'anon cannot approve');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_err($$ select admin_set_verified_review((select min(id) from verified_reviews), 'approved') $$, 'user cannot approve');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t_ok((select count(*) = 2 and bool_and(status = 'pending') from verified_reviews), 'admin sees pending');
select admin_set_verified_review(id, 'approved') from verified_reviews where proof_kind = 'booking';
select admin_set_verified_review(id, 'rejected') from verified_reviews where proof_kind = 'coupon';
reset role;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select count(*) = 1 and bool_and(stars = 5 and author_name = 'أبو علي' and visited_on = today_brussels()) from verified_reviews), 'only approved review public');
select t_err($$ select proof_ref from verified_reviews $$, 'proof stays private');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_delete_verified_review(id) from verified_reviews;
reset role;
delete from coupon_redemptions where code = 'CPN234';
delete from offers where title = 'Review coupon';
delete from bookings where checkin_code in ('RVWOK2', 'RVWNO3', 'RVWOLD');

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 19_verified_reviews'
