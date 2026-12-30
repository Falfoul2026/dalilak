\set QUIET on
\o /dev/null
-- what Yousef or a shop already wrote must stay
update public.listings set description = '{"ar":"نص يوسف"}', hours = '{"mon":[["01:00","02:00"]]}' where id = 9;
\i supabase/snippets/shop-details-from-websites.sql
\i supabase/snippets/shop-details-from-websites.sql
do $t$ begin
  if (select count(*) from public.listings where hours <> '{}'::jsonb and id in (4,10,11,12,15,16,18,19,22,23,30,33,35,36,45,48,50,54,62,77,91,93,173)) <> 23 then raise exception 'TEST FAILED: hours filled'; end if;
  if (select description ->> 'ar' from public.listings where id = 9) <> 'نص يوسف' or (select hours #>> '{mon,0,0}' from public.listings where id = 9) <> '01:00' then raise exception 'TEST FAILED: existing text and hours stay'; end if;
  if (select phone from public.listings where id = 11) is distinct from '0470 93 87 36' then raise exception 'TEST FAILED: missing phone filled'; end if;
  if (select phone from public.listings where id = 10) is distinct from '0488 97 39 13' then raise exception 'TEST FAILED: existing phone stays'; end if;
  if (select hours from public.listings where id = 60) <> '{}'::jsonb then raise exception 'TEST FAILED: no hours when the website contradicts itself'; end if;
end $t$;
\o
\echo '  ok: 25_shop_details'
