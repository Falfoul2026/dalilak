-- Regions of France, Germany, the Netherlands, Spain and Italy; opening a country (0027).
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

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select string_agg(code, ',' order by sort_order) from countries where code <> 'LU') = 'BE,FR,DE,NL,ES,IT', 'six countries');
select t_ok((select string_agg(code, ',') from countries where is_active) = 'BE', 'only Belgium is open');
select t_ok((select string_agg(country || n, ',' order by country) from (select country, count(*) n from provinces group by 1) x)
            = 'BE11,DE16,ES19,FR13,IT20,NL12', 'regions per country');
select t_err($$ select admin_set_country_active('FR', true) $$, 'anon cannot open a country');
select t_err($$ update countries set is_active = true where code = 'FR' $$, 'anon cannot write countries');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ff', false);
select t_err($$ select admin_set_country_active('FR', true) $$, 'a visitor account cannot open a country');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_set_country_active('FR', true);
select t_ok((select is_active from countries where code = 'FR'), 'France open');
select t_err($$ select admin_set_country_active('BE', false) $$, 'Belgium stays open');
select t_err($$ select admin_set_country_active('LU', true) $$, 'no regions: cannot open');
reset role;

-- a shop in Paris is only in the French lists
insert into listings (source, name, slug, category, province, city, status, reviews_google, rating_google)
values ('admin', 'Test Paris', 'test-paris-0027', 'food', 'fr-ile-de-france', 'Paris', 'active', 10, 4.5);
set role anon;
select t_ok((select string_agg(name, ',') from search_listings(p_country => 'FR')) = 'Test Paris', 'in France');
select t_ok(count_listings(p_country => 'FR') = 1 and not exists (select 1 from search_listings('Test Paris', p_country => 'BE') where name = 'Test Paris'), 'not in Belgium');
select t_ok((select count(*) from top_rated(p_country => 'FR')) = 1, 'top rated in France');
reset role;
delete from listings where slug = 'test-paris-0027';
update countries set is_active = false where code = 'FR';

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 21_europe_regions'
