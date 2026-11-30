-- Pinned featured listing (0012): M et Mme Falfoul (id 1) is always the first featured place.
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
grant execute on function public.t_ok(boolean, text) to anon, authenticated, service_role;

-- many other premium restaurants (more than the home strip shows)
update listings set is_premium = true, premium_until = now() + interval '30 days'
 where id in (select id from listings where category = 'food' and id <> 1 order by id limit 15);
update listings set status = 'active', is_premium = true, premium_until = null, category = 'food' where id = 1;

set role anon;
select t_ok((select pinned from listings where id = 1), 'id 1 is pinned');
select t_ok((select count(*) from listings where pinned) = 1, 'only id 1 is pinned');
select t_ok((select count(*) from featured_listings(null, null, 'seed-' || g, 10)) = 10, 'strip still full') from generate_series(1, 3) g;
select t_ok((select id from featured_listings(null, null, 'seed-' || g, 10) limit 1) = 1, 'first in the strip, seed ' || g) from generate_series(1, 30) g;
select t_ok((select id from featured_listings('food', null, 'x' || g, 100) limit 1) = 1, 'first on the picks page') from generate_series(1, 10) g;
select t_ok((select id from search_listings(null, 'food') limit 1) = 1, 'first in restaurant results');
select t_ok((select bool_and(premium_active(l)) from (select * from search_listings(null, 'food') limit 16) l), 'other premium places follow');
-- others still rotate
select t_ok((select count(distinct (select id from featured_listings(null, null, 's' || g, 10) offset 1 limit 1)) from generate_series(1, 30) g) > 1, 'the rest still rotates');
-- top rated is untouched by payment or pinning
select t_ok(not exists (select 1 from top_rated() where id = 1 and (select reviews_google + app_reviews_count from listings where id = 1) = 0), 'top rated: no ratings, not listed');
-- not premium any more -> not first (pinning never bypasses payment)
reset role;
update listings set is_premium = false, premium_until = now() - interval '1 day' where id = 1;
set role anon;
select t_ok(not exists (select 1 from featured_listings(null, null, 's', 100) where id = 1), 'not featured when premium is off');
select t_ok((select id from search_listings(null, 'food') limit 1) <> 1, 'not boosted when premium is off');
reset role;
update listings set is_premium = true, premium_until = null where id = 1;
drop function public.t_ok(boolean, text);
\o
\echo '  ok: 10_pinned'
