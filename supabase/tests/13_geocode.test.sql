-- Coordinates for «الأقرب لي» (0016): only the scheduled job (service_role) reads the to-do list and stores results.
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
create or replace function public.t_err(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then return; end;
  raise exception 'TEST FAILED (no error): %', msg;
end $$;
grant execute on function public.t_ok(boolean, text), public.t_err(text, text) to anon, authenticated, service_role;

update listings set status = 'active', address = 'Rue de la Violette 32', city = 'Bruxelles', lat = null, lng = null, geo_checked_at = null where id = 1;

-- visitors and logged-in users cannot use the job functions
set role anon;
select t_err($$ select * from geocode_todo(5) $$, 'anon cannot list');
select t_err($$ select set_listing_geo(1, 50.8, 4.3) $$, 'anon cannot set');
set role authenticated;
select t_err($$ select set_listing_geo(1, 50.8, 4.3) $$, 'authenticated cannot set');

set role service_role;
select t_ok(exists (select 1 from geocode_todo(1000) where id = 1), 'place without coordinates is to do');
select t_ok(set_listing_geo(1, 50.8467, 4.3525), 'stores Belgian coordinates');
select t_ok(not exists (select 1 from geocode_todo(1000) where id = 1), 'done once');
select t_ok(not set_listing_geo(2, 48.85, 2.35), 'outside Belgium is not stored');
reset role;
select t_ok((select lat from listings where id = 1) = 50.8467, 'lat saved');
select t_ok((select lat is null and geo_checked_at is not null from listings where id = 2), 'not found is marked checked');

-- coordinates are public with the listing
set role anon;
select t_ok((select lng from listings where id = 1) = 4.3525, 'visitors read coordinates');
reset role;

-- a new address clears the old coordinates (so the job looks it up again); other edits keep them
update listings set phone = '0472000000' where id = 1;
select t_ok((select lat from listings where id = 1) is not null, 'phone change keeps coordinates');
update listings set address = 'Rue Neuve 1' where id = 1;
select t_ok((select lat is null and geo_checked_at is null from listings where id = 1), 'address change clears coordinates');
update listings set address = 'Rue Neuve 2', lat = 50.85, lng = 4.35 where id = 1;
select t_ok((select lat from listings where id = 1) = 50.85, 'explicit new coordinates are kept');

drop function public.t_ok(boolean, text);
drop function public.t_err(text, text);
\o
\echo '  ok: 13_geocode'
