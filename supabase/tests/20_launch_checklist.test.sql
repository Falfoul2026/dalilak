-- Launch checklist (0026): checked Arabic with a date, hours by the admin, sorting, number of results, clean names.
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

select t_ok(not exists (select 1 from listings where city like '%1060%'), 'clean cities');
select t_ok(not exists (select 1 from listings where arabic_verified_on is not null), 'nothing counts as checked before the admin says so');

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_err($$ select admin_set_arabic_verified(2, true) $$, 'anon cannot verify');
select t_err($$ select admin_set_hours(2, '{}') $$, 'anon cannot set hours');
select t_ok(count_listings() = (select count(*) from listings where status = 'active'), 'count = all active');
select t_ok(count_listings('مطعم', null, 'brussels', 'BE') = (select count(*) from search_listings('مطعم', null, 'brussels', true, 100, 0, 'BE')), 'count = rows of the same search');
select t_ok(count_listings('zzzzqqq') = 0, 'nothing found');
select t_ok((select array_agg(reviews_google) = (select array_agg(r order by r desc) from (select reviews_google r from listings where status = 'active' order by 1 desc limit 20) x)
             from (select reviews_google from search_listings(p_boost => false, p_limit => 20, p_sort => 'reviews')) s), 'most reviews first');
select t_ok((select name from search_listings(p_boost => false, p_limit => 1, p_sort => 'name')) = (select name from listings where status = 'active' order by lower(name) limit 1), 'by name');
select t_ok((select array_agg(id) from (select id from search_listings(p_category => 'food', p_boost => false, p_limit => 10, p_sort => 'rating')) a)
          = (select array_agg(id) from (select id from top_rated('food', null, 10)) b), 'rating sort = the top rated order');
select t_ok((select premium_active(l) from search_listings(p_limit => 1) l), 'default: paid first (labelled in the app)');
reset role;

update listings set languages = '{}' where id in (2, 3);
update listings set info_updated_on = '2026-01-01' where id in (2, 3);
update listings set reviews_google = reviews_google + 1 where id = 3;
select t_ok((select info_updated_on = '2026-01-01' from listings where id = 3), 'a new rating is not an update of the details');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select t_ok(admin_set_arabic_verified(2, true) = today_brussels(), 'returns the day');
select admin_set_hours(3, '{"mon":[["09:00","18:00"]]}');
select t_err($$ select admin_set_hours(3, '[]') $$, 'hours must be an object');
reset role;
select t_ok((select arabic_verified_on = today_brussels() and language_verified and languages = '{ar}' and info_updated_on = today_brussels() from listings where id = 2), 'checked today');
select t_ok((select hours ? 'mon' and info_updated_on = today_brussels() from listings where id = 3), 'hours saved');
set role authenticated;
select admin_set_arabic_verified(2, false);
reset role;
select t_ok((select arabic_verified_on is null and not language_verified from listings where id = 2), 'unchecked again');

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 20_launch_checklist'
