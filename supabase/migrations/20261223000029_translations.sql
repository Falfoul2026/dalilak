-- Dalilak – 0029: translations of what the admin types himself (banner titles, offers, Buy & Sell/housing ads, jobs, events and
-- Bruno's words). Until now each had one text only, so French, Dutch and English visitors read Arabic (tester feedback, 23 Dec 2026).
-- `i18n` holds the other languages: {"fr": {"title": "...", "description": "..."}, "nl": {...}}. The original text stays where it
-- is and is shown when there is no translation. Does not depend on 0026-0028. Run once in the Supabase SQL editor (safe to run again).

alter table public.banners     add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.offers      add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.ads         add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.posts       add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.bruno_picks add column if not exists i18n jsonb not null default '{}'::jsonb;

-- When the original text changes and the translations do not (a shop edits its offer in /owner), the old translations are
-- dropped: a wrong old price or discount in French is worse than the original text. The admin form saves them again.
create or replace function public.drop_stale_i18n()
returns trigger language plpgsql set search_path = '' as $$
declare
  k text;
begin
  if new.i18n is distinct from old.i18n then return new; end if;
  foreach k in array array['title', 'description', 'note', 'time_text', 'details'] loop
    if (to_jsonb(new) -> k) is distinct from (to_jsonb(old) -> k) then
      new.i18n := '{}'::jsonb;
      return new;
    end if;
  end loop;
  return new;
end $$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['banners', 'offers', 'ads', 'posts', 'bruno_picks'] loop
    execute format('drop trigger if exists %I on public.%I', tbl || '_stale_i18n', tbl);
    execute format('create trigger %I before update on public.%I for each row execute function public.drop_stale_i18n()', tbl || '_stale_i18n', tbl);
  end loop;
end $$;

-- Saves all translations of one row (replaces the old ones). Unknown languages and fields and empty texts are left out.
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
  foreach lg in array array['ar', 'fr', 'nl', 'en'] loop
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

revoke execute on function public.admin_save_i18n(text, bigint, jsonb), public.drop_stale_i18n() from public, anon, authenticated;
grant execute on function public.admin_save_i18n(text, bigint, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Translations of the Arabic-only texts that were on the site on 23 Dec 2026. Only fills what is still empty.
-- ---------------------------------------------------------------------------
update public.ads set i18n = '{
  "fr": {"title": "Restaurant à vendre", "description": "Restaurant à vendre à Bruxelles, près de la Place Royale et de la gare de Bruxelles-Central."},
  "nl": {"title": "Restaurant te koop", "description": "Restaurant te koop in Brussel, vlak bij het Koningsplein en het station Brussel-Centraal."},
  "en": {"title": "Restaurant for sale", "description": "Restaurant for sale in Brussels, near Place Royale and Brussels Central station."}
}'::jsonb where id = 1 and trim(title) = 'مطعم للبيع' and i18n = '{}'::jsonb;

update public.listings l
   set description = v.texts || (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
                                   from jsonb_each_text(l.description) e where trim(e.value) <> '')
  from (values
    ('m-et-mme-falfoul-bruxelles', 'أول مطعم أردني%', '{
      "fr": "Premier restaurant jordanien de Bruxelles. Mansaf et cuisine jordanienne.",
      "nl": "Het eerste Jordaanse restaurant van Brussel. Mansaf en Jordaanse keuken.",
      "en": "The first Jordanian restaurant in Brussels. Mansaf and Jordanian food."}'::jsonb),
    ('al-barmaki-bruxelles', 'أول مطعم لبناني%', '{
      "fr": "Premier restaurant libanais de Belgique, ouvert depuis 1978 au cœur de Bruxelles, près de la Grand-Place. Mezzés libanais variés et grillades, ambiance orientale chaleureuse. Réservation conseillée.",
      "nl": "Het eerste Libanese restaurant van België, open sinds 1978 in het hart van Brussel, vlak bij de Grote Markt. Gevarieerde Libanese mezze en grillgerechten, warme oosterse sfeer. Reserveren aanbevolen.",
      "en": "The first Lebanese restaurant in Belgium, open since 1978 in the heart of Brussels, near the Grand-Place. Varied Lebanese mezze and grills, warm oriental atmosphere. Booking recommended."}'::jsonb),
    ('ali-transport', 'شركة شحن%', '{
      "fr": "Société de transport : meubles, déménagements et marchandises, en Belgique et à l’étranger.",
      "nl": "Transportbedrijf: meubels, verhuizingen en goederen, in België en naar het buitenland.",
      "en": "Transport company: furniture, home removals and goods, in Belgium and abroad."}'::jsonb)
  ) as v(slug, starts, texts)
 where l.slug = v.slug and trim(l.description ->> 'ar') like v.starts
   and trim(concat(l.description ->> 'fr', l.description ->> 'nl', l.description ->> 'en')) = '';
