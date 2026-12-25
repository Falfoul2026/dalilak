-- Translations of ads, offers, banners, jobs/events and Bruno's words (0029).
\set QUIET on
\o /dev/null
create or replace function public.t_ok(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'TEST FAILED: %', msg; end if; end $$;
create or replace function public.t_err(stmt text, code text, msg text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then
    if sqlerrm like '%' || code || '%' then return; end if;
    raise exception 'TEST FAILED (wrong error %): %', sqlerrm, msg;
  end;
  raise exception 'TEST FAILED (should have failed): %', msg;
end $$;
grant execute on function public.t_ok(boolean, text), public.t_err(text, text, text) to anon, authenticated;

insert into banners (title, image_path) values ('خصم كبير', '1/a.jpg');
insert into offers (listing_id, title, discount_percent, description, starts_on, ends_on)
  values (1, 'غداء', 20, 'كل يوم', today_brussels(), today_brussels() + 5);

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_err($$ select admin_save_i18n('banner', 1, '{}') $$, 'permission denied', 'anon cannot translate');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
select t_err($$ select admin_save_i18n('banner', 1, '{}') $$, 'admin', 'a normal user cannot translate');
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select admin_save_i18n('banner', (select max(id) from banners), '{"fr":{"title":" Grande remise ","x":"no","description":""},"xx":{"title":"no"},"nl":{"title":" "},"en":"no"}');
select t_ok((select i18n = '{"fr":{"title":"Grande remise"}}' from banners order by id desc limit 1), 'only known, filled texts are kept');
-- German, Spanish and Italian (0030)
select admin_save_i18n('banner', (select max(id) from banners), '{"fr":{"title":"Grande remise"},"de":{"title":"Großer Rabatt"},"es":{"title":"Gran descuento"},"it":{"title":"Grande sconto"}}');
select t_ok((select i18n ?& array['fr', 'de', 'es', 'it'] from banners order by id desc limit 1), 'the three new languages are kept');
select admin_save_i18n('offer', (select max(id) from offers), '{"fr":{"title":"Déjeuner","description":"Tous les jours"}}');
select t_err($$ select admin_save_i18n('listing', 1, '{}') $$, 'bad_kind', 'unknown kind');
select t_err($$ select admin_save_i18n('ad', 999999, '{}') $$, 'not_found', 'unknown row');
reset role;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select t_ok((select i18n -> 'fr' ->> 'title' = 'Déjeuner' from offers order by id desc limit 1), 'visitors read the translation');
select t_err($$ update offers set i18n = '{}' $$, 'permission denied', 'visitors cannot write it');
reset role;

-- other changes keep the translations, a new original text drops them
update offers set ends_on = ends_on + 1 where id = (select max(id) from offers);
select t_ok((select i18n ? 'fr' from offers order by id desc limit 1), 'dates do not touch the translations');
update offers set title = 'عشاء' where id = (select max(id) from offers);
select t_ok((select i18n = '{}' from offers order by id desc limit 1), 'a new title drops the old translations');
update banners set sort_order = 9 where id = (select max(id) from banners);
select t_ok((select i18n ? 'fr' from banners order by id desc limit 1), 'moving a banner keeps them');

delete from offers where id = (select max(id) from offers);
delete from banners where id = (select max(id) from banners);
drop function public.t_ok(boolean, text);
drop function public.t_err(text, text, text);
\o
\echo '  ok: 23_translations'
