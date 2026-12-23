-- Dalilak – 0030: German, Spanish and Italian (Yousef, 23 Dec 2026: everything follows the visitor's language).
-- The translations of banners, offers, ads, jobs/events and Bruno's words (0029) now accept the three new languages, and the
-- texts translated by 0029 get them too. Needs 0029. Run once in the Supabase SQL editor (safe to run again).

create or replace function public.admin_save_i18n(p_kind text, p_id bigint, p jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  tbl text := case p_kind when 'banner' then 'banners' when 'offer' then 'offers' when 'ad' then 'ads'
                          when 'post' then 'posts' when 'pick' then 'bruno_picks' end;
  clean jsonb := '{}'::jsonb;
  texts jsonb;
  lg text;
  n int;
begin
  perform public.assert_admin();
  if tbl is null then raise exception 'bad_kind'; end if;
  foreach lg in array array['ar', 'fr', 'nl', 'en', 'de', 'es', 'it'] loop
    if jsonb_typeof(p -> lg) is distinct from 'object' then continue; end if;
    select jsonb_object_agg(key, left(trim(value #>> '{}'), 5000)) into texts
      from jsonb_each(p -> lg)
     where jsonb_typeof(value) = 'string' and trim(value #>> '{}') <> ''
       and (key in ('title', 'description', 'note', 'time_text') or key ~ '^d_[a-z]{1,20}$');
    if texts is not null then clean := clean || jsonb_build_object(lg, texts); end if;
  end loop;
  execute format('update public.%I set i18n = $1 where id = $2', tbl) using clean, p_id;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'not_found'; end if;
end $$;

revoke execute on function public.admin_save_i18n(text, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.admin_save_i18n(text, bigint, jsonb) to authenticated;

-- Existing translations win over these (the right side of ||).
update public.ads set i18n = '{
  "de": {"title": "Restaurant zu verkaufen", "description": "Restaurant in Brüssel zu verkaufen, nahe der Place Royale und dem Bahnhof Brüssel-Zentral."},
  "es": {"title": "Restaurante en venta", "description": "Restaurante en venta en Bruselas, cerca de la Place Royale y de la estación de Bruselas Central."},
  "it": {"title": "Ristorante in vendita", "description": "Ristorante in vendita a Bruxelles, vicino a Place Royale e alla stazione di Bruxelles Centrale."}
}'::jsonb || i18n where id = 1 and trim(title) = 'مطعم للبيع';

update public.listings l
   set description = v.texts || (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
                                   from jsonb_each_text(l.description) e where trim(e.value) <> '')
  from (values
    ('m-et-mme-falfoul-bruxelles', 'أول مطعم أردني%', '{
      "de": "Das erste jordanische Restaurant in Brüssel. Mansaf und jordanische Küche.",
      "es": "El primer restaurante jordano de Bruselas. Mansaf y cocina jordana.",
      "it": "Il primo ristorante giordano di Bruxelles. Mansaf e cucina giordana."}'::jsonb),
    ('al-barmaki-bruxelles', 'أول مطعم لبناني%', '{
      "de": "Das erste libanesische Restaurant Belgiens, seit 1978 im Herzen von Brüssel, nahe der Grand-Place. Vielfältige libanesische Mezze und Grillgerichte, warme orientalische Atmosphäre. Reservierung empfohlen.",
      "es": "El primer restaurante libanés de Bélgica, abierto desde 1978 en el corazón de Bruselas, cerca de la Grand-Place. Mezze libaneses variados y parrilla, cálido ambiente oriental. Se recomienda reservar.",
      "it": "Il primo ristorante libanese del Belgio, aperto dal 1978 nel cuore di Bruxelles, vicino alla Grand-Place. Mezze libanesi varie e grigliate, calda atmosfera orientale. Prenotazione consigliata."}'::jsonb),
    ('ali-transport', 'شركة شحن%', '{
      "de": "Transportunternehmen: Möbel, Umzüge und Waren, in Belgien und ins Ausland.",
      "es": "Empresa de transporte: muebles, mudanzas y mercancías, en Bélgica y al extranjero.",
      "it": "Azienda di trasporti: mobili, traslochi e merci, in Belgio e all’estero."}'::jsonb)
  ) as v(slug, starts, texts)
 where l.slug = v.slug and trim(l.description ->> 'ar') like v.starts;
