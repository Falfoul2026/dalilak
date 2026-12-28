\set QUIET on
\o /dev/null
\i supabase/snippets/add-hijama-arabic-schools.sql
\i supabase/snippets/add-hijama-arabic-schools.sql
do $t$ begin
  if (select count(*) from public.listings where type_label = 'حجامة' and category = 'doc') <> 4 then raise exception 'TEST FAILED: hijama places, once each'; end if;
  if (select count(*) from public.listings where type_label = 'تعليم العربي' and category = 'edu') <> 9 then raise exception 'TEST FAILED: Arabic lessons, 7 new and 2 relabelled'; end if;
  if exists (select 1 from public.listings where type_label in ('حجامة', 'تعليم العربي') and (is_premium or arabic_verified_on is not null)) then raise exception 'TEST FAILED: no paid place, no Arabic claim'; end if;
end $t$;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
do $t$ begin
  if (select count(*) from public.listings where type_label = 'حجامة') <> 4 then raise exception 'TEST FAILED: public sees hijama'; end if;
  if exists (select 1 from public.listings where name = 'Beit asbl') then raise exception 'TEST FAILED: Beit stays hidden until checked'; end if;
end $t$;
reset role;
\o
\echo '  ok: 24_hijama_schools'
