-- Dalilak – 0026: checklist before the Google Play launch (Yousef, 22 Dec 2026).
--  * «بيحكي عربي – تم التحقق» only for shops Yousef really checked, with the date.
--  * Opening hours can be entered by the admin for any shop; «آخر تحديث» date of the public details.
--  * Search: number of results and clear sorting.
--  * Buy & Sell: kind of seller, structured details; valuable ads need a photo and a known seller to go live.
--  * Shorter shop names (Google Maps keyword names) and one spelling per city.
-- Run once in the Supabase SQL editor (safe to run again).

-- ---------------------------------------------------------------------------
-- 1) Cleaner names and cities. Only rows that still have the imported text are changed; slugs stay the same.
-- ---------------------------------------------------------------------------
update public.listings l set name = v.new_name
  from (values
  (6, 'East at West Restaurant Libanais Bruxelles', 'East at West'),
  (18, 'My Falafel Restaurant Libanais Palestinien', 'My Falafel'),
  (38, 'Restaurant Syrien Bruxelles - Les Jours de Damas 2 أيام دمشق', 'Les Jours de Damas 2 – أيام دمشق'),
  (42, 'Restaurant ibn Syria مطعم إبن سوريا', 'Ibn Syria – مطعم ابن سوريا'),
  (44, 'Healthy & Beldy Boucherie Halal & Ethique', 'Healthy & Beldy'),
  (49, 'PALESTIJNS RESTAURANT', 'Palestijns Restaurant'),
  (54, 'Boucherie Al Itihad srl', 'Boucherie Al Itihad'),
  (55, 'Hicham Boucherie Halal', 'Boucherie Hicham'),
  (56, 'Boucherie Mutsaard Slagerij HALAL', 'Boucherie Mutsaard'),
  (60, 'Slagerij Aman (Halal)', 'Slagerij Aman'),
  (62, 'Boucherie Lapere Halal', 'Boucherie Lapere'),
  (63, 'Slagerij El Nour bvba', 'Slagerij El Nour'),
  (72, 'Boucherie Queen Rose( Halal  )', 'Boucherie Queen Rose'),
  (77, 'Samir Markt Borgerhout – Marokkaanse Specialiteiten & Versmarkt', 'Samir Markt Borgerhout'),
  (78, 'Boucherie l''Atomium Halal Beenhouwerij', 'Boucherie l''Atomium'),
  (80, 'Boucherie halal de la citadelle', 'Boucherie de la Citadelle'),
  (81, 'BOUCHERIE ARGANA HALAL', 'Boucherie Argana'),
  (92, 'Dr Yosri Fhaiel - Dentiste / orthodontiste à Bruxelles', 'Dr Yosri Fhaiel'),
  (94, 'Avocat Hamid El Abouti - Tribunal Police Bruxelles - Tribunal Correctionnel - infractions de la route - stupéfiants - salduz', 'Avocat Hamid El Abouti'),
  (95, 'Israya Store Antwerp – Luxe Kaftan Winkel in Antwerpen', 'Israya Store Antwerp'),
  (98, 'Avocats Halabi & Associés Avocats droit de l’immigration et de la famille', 'Avocats Halabi & Associés'),
  (101, 'cabinet dentaire Tebache', 'Cabinet dentaire Tebache'),
  (102, 'Mohand Ali & Associés - Pénal et Roulage', 'Mohand Ali & Associés'),
  (110, 'Cabinet d’avocats El Ouahi & Willem – LAW FIRM MTW', 'Cabinet d''avocats El Ouahi & Willem'),
  (112, 'Housna Hamdi Avocat - Liege Ans Famille', 'Avocat Housna Hamdi'),
  (113, 'Caftan Golcci - Location Caftans Bruxelles', 'Caftan Golcci'),
  (122, 'Avocat droit routier Bruxelles - Cabinet d''Avocat El Ouahi Karim', 'Cabinet d''avocat El Ouahi Karim'),
  (128, 'Nisa - Boutique de vêtements islamiques', 'Nisa'),
  (133, 'GAZELLE INTERNATIONAL', 'Gazelle International'),
  (135, 'Dr El Ammouri Youssef Médecin Généraliste', 'Dr El Ammouri Youssef'),
  (143, 'Souidi & Souidi Advocaten BVBA', 'Souidi & Souidi Advocaten'),
  (147, 'La Médina - Pâtisserie Orientales et Maghrébines', 'La Médina'),
  (148, 'Voyages Moulouya liége', 'Voyages Moulouya'),
  (149, 'Mohamed ABDOU, Traducteur juré (Français-Arabe) محمد عبده - مترجم مُحلَّف فرنسي عربي', 'Mohamed Abdou – محمد عبده'),
  (150, 'Reve de femmes - Caftans - Ventes et locations', 'Reve de femmes'),
  (159, 'Avocat droit de la famille - Mouna Madani', 'Avocat Mouna Madani'),
  (160, 'Nabil Lalaoui - Avocat Bruxelles', 'Avocat Nabil Lalaoui'),
  (165, 'Dr Ali Najm-Eddine (médecin généraliste) - SYNLAB Centre de Prélèvement', 'Dr Ali Najm-Eddine'),
  (169, 'Kissai Amina - Psychologue Bruxelles', 'Kissai Amina'),
  (170, 'Abdellatif Kanfaoui Médecin Généraliste Bruxelles', 'Abdellatif Kanfaoui'),
  (177, 'Avocat Yamen MIDANI - Avocat à Bruxelles', 'Avocat Yamen Midani'),
  (179, 'VOYAGE CHAMS (messagerie vers le Maroc)', 'Voyage Chams'),
  (180, 'Salwa Annia - Psychologue clinicienne - Ado & Adultes', 'Salwa Annia'),
  (181, 'MAISON HAMMADA CAFTAN', 'Maison Hammada Caftan'),
  (182, 'Imane Benfrika - Psychologue Jette', 'Imane Benfrika'),
  (185, 'Linda Dridi- Psychologue Arabe-Français à Bruxelles 1050', 'Linda Dridi'),
  (186, 'Amal El Khaloufi - Psychologue', 'Amal El Khaloufi'),
  (188, 'Belgica Lingua Vertaalbureau مترجم محلف فلسطيني بلجيكا Sworn Translator EN NL ARمترجم محلف عربية هولندية إنجليزية وعبرية', 'Belgica Lingua'),
  (192, 'Baklawa SRL , Diaa Daiaa , Vénicia Food', 'Baklawa – Vénicia Food'),
  (198, 'BOOKINGOMRA｜Agence Omra 2024 2025｜Bruxelles Belgique', 'BookingOmra'),
  (199, 'Hassan Jarfi, Traducteur Liège - حسن جرفي، مترجم محلف بلجيكا', 'Hassan Jarfi – حسن جرفي'),
  (201, 'Asmae Bakach Lanjri - Psychologue Bruxelles', 'Asmae Bakach Lanjri'),
  (221, 'Moskee El Fath en Nassr (Grote Moskee van hoboken)', 'Moskee El Fath en Nassr'),
  (252, 'Mosquee Assalam De Liege', 'Mosquée Assalam de Liège')
  ) as v(id, old_name, new_name)
 where l.id = v.id and l.name = v.old_name;

update public.listings set city = 'Saint-Gilles' where city = 'Saint-Gilles, 1060 Bruxelles';
update public.listings set city = 'Molenbeek-Saint-Jean' where city in ('Sint-Jans-Molenbeek', 'Molenbeek');
update public.listings set city = 'Antwerpen' where city in ('Anvers', 'Antwerp');
update public.listings set city = 'Bruxelles' where city in ('Brussel', 'Brussels', 'bruxelles');

-- ---------------------------------------------------------------------------
-- 2) Arabic really checked (date), and the date the public details last changed.
-- ---------------------------------------------------------------------------
alter table public.listings add column if not exists arabic_verified_on date;
do $$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'listings' and column_name = 'info_updated_on') then
    alter table public.listings add column info_updated_on date;
    update public.listings set info_updated_on = (created_at at time zone 'Europe/Brussels')::date;
    alter table public.listings alter column info_updated_on set default public.today_brussels();
    alter table public.listings alter column info_updated_on set not null;
  end if;
end $$;

-- Ratings, premium status and photos do not count as an update of the details.
create or replace function public.touch_listing_info()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.name, new.category, new.type_label, new.province, new.city, new.address, new.phone, new.website, new.languages,
      new.description, new.hours, new.temp_closed, new.arabic_verified_on)
     is distinct from
     (old.name, old.category, old.type_label, old.province, old.city, old.address, old.phone, old.website, old.languages,
      old.description, old.hours, old.temp_closed, old.arabic_verified_on) then
    new.info_updated_on := public.today_brussels();
  end if;
  return new;
end $$;
revoke execute on function public.touch_listing_info() from public, anon, authenticated;
drop trigger if exists listings_info_touch on public.listings;
create trigger listings_info_touch before update on public.listings for each row execute function public.touch_listing_info();

create or replace function public.admin_set_arabic_verified(p_id bigint, p_on boolean)
returns date language plpgsql security definer set search_path = '' as $$
declare
  v_day date := case when p_on then public.today_brussels() end;
begin
  perform public.assert_admin();
  update public.listings
     set arabic_verified_on = v_day,
         language_verified = p_on,
         languages = case when p_on and not ('ar' = any (languages)) then array['ar'] || languages else languages end
   where id = p_id;
  if not found then raise exception 'listing_not_found'; end if;
  return v_day;
end $$;

create or replace function public.admin_set_hours(p_id bigint, p_hours jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if jsonb_typeof(p_hours) is distinct from 'object' or char_length(p_hours::text) > 2000 then raise exception 'bad_form'; end if;
  update public.listings set hours = p_hours where id = p_id;
  if not found then raise exception 'listing_not_found'; end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3) Search with a clear order, and the number of results.
--    p_sort: 'best' (paid first when p_boost, then text match, then rating score) | 'rating' | 'reviews' | 'name'
-- ---------------------------------------------------------------------------
drop function if exists public.search_listings(text, text, text, boolean, int, int, text);
create or replace function public.search_listings(
  q          text    default null,
  p_category text    default null,
  p_province text    default null,
  p_boost    boolean default true,
  p_limit    int     default 50,
  p_offset   int     default 0,
  p_country  text    default null,
  p_sort     text    default 'best'
)
returns setof public.listings
language sql stable set search_path = '' as $$
  with params as (select nullif(public.normalize_text(trim(q)), '') as nq)
  select l.*
    from public.listings l
    join public.categories c on c.slug = l.category
    join public.provinces pr on pr.slug = l.province
    cross join params p
   where l.status = 'active'
     and (p_category is null or l.category = p_category)
     and (p_province is null or l.province = p_province)
     and (p_country is null or pr.country = p_country)
     and (p.nq is null
          or l.search_doc like '%' || p.nq || '%'
          or extensions.word_similarity(p.nq, l.search_doc) > 0.45
          or public.normalize_text(c.name_ar || ' ' || c.name_fr || ' ' || c.name_nl || ' ' || c.name_en)
               like '%' || p.nq || '%')
   order by
     case when p_boost and public.premium_active(l) then (case when l.pinned then 0 else 1 end) else 2 end,
     case when p_sort = 'name' then lower(l.name) end,
     case when p_sort = 'reviews' then l.reviews_google end desc nulls last,
     case when p_sort = 'best' and p.nq is not null and l.search_doc not like '%' || p.nq || '%' then 1 else 0 end,
     case when l.reviews_google + l.app_reviews_count > 0 then public.rating_score(l) end desc nulls last,
     l.reviews_google desc,
     l.id
   limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0)
$$;

create or replace function public.count_listings(
  q          text default null,
  p_category text default null,
  p_province text default null,
  p_country  text default null
)
returns int language sql stable set search_path = '' as $$
  with params as (select nullif(public.normalize_text(trim(q)), '') as nq)
  select count(*)::int
    from public.listings l
    join public.categories c on c.slug = l.category
    join public.provinces pr on pr.slug = l.province
    cross join params p
   where l.status = 'active'
     and (p_category is null or l.category = p_category)
     and (p_province is null or l.province = p_province)
     and (p_country is null or pr.country = p_country)
     and (p.nq is null
          or l.search_doc like '%' || p.nq || '%'
          or extensions.word_similarity(p.nq, l.search_doc) > 0.45
          or public.normalize_text(c.name_ar || ' ' || c.name_fr || ' ' || c.name_nl || ' ' || c.name_en)
               like '%' || p.nq || '%')
$$;

-- ---------------------------------------------------------------------------
-- 4) Buy & Sell: who sells (public: only the kind, never the name) and structured details.
-- ---------------------------------------------------------------------------
alter table public.ads add column if not exists seller_type text;
alter table public.ads drop constraint if exists ads_seller_type_check;
alter table public.ads add constraint ads_seller_type_check check (seller_type in ('owner', 'broker', 'shop'));
alter table public.ads add column if not exists details jsonb not null default '{}'::jsonb;
alter table public.ads drop constraint if exists ads_details_check;
alter table public.ads add constraint ads_details_check check (jsonb_typeof(details) = 'object' and char_length(details::text) <= 4000);

/* Businesses, property, cars and rentals, and anything from 1,000 €. */
create or replace function public.ad_is_valuable(p_category public.ad_category, p_price numeric)
returns boolean language sql immutable set search_path = '' as $$
  select p_category::text in ('business', 'real_estate', 'cars', 'room', 'flat') or coalesce(p_price, 0) >= 1000
$$;

/* Raises when a valuable ad may not go live yet: no photo, or the seller is not known. */
create or replace function public.assert_ad_ready(p_id bigint)
returns void language plpgsql stable security definer set search_path = '' as $$
declare
  a public.ads;
begin
  select * into a from public.ads where id = p_id;
  if not public.ad_is_valuable(a.category, a.price_eur) then return; end if;
  if not exists (select 1 from public.ad_photos where ad_id = p_id) then raise exception 'photo_needed'; end if;
  if a.seller_type is null or not exists (select 1 from public.ads_private
       where ad_id = p_id and nullif(trim(seller_name), '') is not null) then
    raise exception 'seller_needed';
  end if;
end $$;

create or replace function public.admin_save_ad(p_id bigint, p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := p_id;
  st public.ad_status := coalesce((p ->> 'status')::public.ad_status, 'active');
  price numeric := nullif(trim(coalesce(p ->> 'price_eur', '')), '')::numeric;
  fee numeric := nullif(trim(coalesce(p ->> 'fee_eur', '')), '')::numeric;
  paid boolean := coalesce((p ->> 'fee_paid')::boolean, false);
  feat date := nullif(trim(coalesce(p ->> 'featured_until', '')), '')::date;
  accepted timestamptz := nullif(trim(coalesce(p ->> 'terms_accepted_at', '')), '')::timestamptz;
  v_seller text := nullif(trim(coalesce(p ->> 'seller_type', '')), '');
  v_details jsonb := case when jsonb_typeof(p -> 'details') = 'object' then p -> 'details' else '{}'::jsonb end;
begin
  perform public.assert_admin();
  if st = 'active' and coalesce(fee, 0) > 0 and not paid then raise exception 'fee_unpaid'; end if;
  if v_id is null then
    insert into public.ads (title, category, city, price_eur, description, status, sold_at, featured_until, seller_type, details)
    values (trim(p ->> 'title'), (p ->> 'category')::public.ad_category, trim(p ->> 'city'), price,
            coalesce(p ->> 'description', ''), st, case when st = 'sold' then now() end, feat, v_seller, v_details)
    returning id into v_id;
    update public.ads
       set slug = v_id::text || coalesce('-' || nullif(left(public.slugify(p ->> 'title'), 60), ''), '')
     where id = v_id;
  else
    update public.ads set
      title = trim(p ->> 'title'),
      category = (p ->> 'category')::public.ad_category,
      city = trim(p ->> 'city'),
      price_eur = price,
      description = coalesce(p ->> 'description', ''),
      sold_at = case when st = 'sold' then coalesce(sold_at, now()) else null end,
      status = st,
      featured_until = feat,
      seller_type = case when p ? 'seller_type' then v_seller else seller_type end,
      details = case when p ? 'details' then v_details else details end
    where id = v_id;
    if not found then raise exception 'ad_not_found'; end if;
  end if;

  insert into public.ads_private (ad_id, commission, seller_name, seller_phone, notes, fee_eur, fee_paid, terms_accepted_at)
  values (v_id, nullif(trim(p ->> 'commission'), ''), nullif(trim(p ->> 'seller_name'), ''),
          nullif(trim(p ->> 'seller_phone'), ''), nullif(trim(p ->> 'notes'), ''), fee, paid, accepted)
  on conflict (ad_id) do update set
    commission = excluded.commission, seller_name = excluded.seller_name,
    seller_phone = excluded.seller_phone, notes = excluded.notes,
    fee_eur = excluded.fee_eur, fee_paid = excluded.fee_paid, terms_accepted_at = excluded.terms_accepted_at;
  if st = 'active' then perform public.assert_ad_ready(v_id); end if;
  return v_id;
end $$;

create or replace function public.admin_set_ad_status(p_id bigint, p_status public.ad_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if p_status = 'active' then
    if exists (select 1 from public.ads_private where ad_id = p_id and coalesce(fee_eur, 0) > 0 and not fee_paid) then
      raise exception 'fee_unpaid';
    end if;
    perform public.assert_ad_ready(p_id);
  end if;
  update public.ads
     set status = p_status,
         sold_at = case when p_status = 'sold' then coalesce(sold_at, now()) else null end
   where id = p_id;
end $$;

-- ---------------------------------------------------------------------------
-- Rights
-- ---------------------------------------------------------------------------
revoke execute on function
  public.search_listings(text, text, text, boolean, int, int, text, text),
  public.count_listings(text, text, text, text),
  public.admin_set_arabic_verified(bigint, boolean), public.admin_set_hours(bigint, jsonb),
  public.ad_is_valuable(public.ad_category, numeric), public.assert_ad_ready(bigint),
  public.admin_save_ad(bigint, jsonb), public.admin_set_ad_status(bigint, public.ad_status)
from public, anon, authenticated;
grant execute on function
  public.search_listings(text, text, text, boolean, int, int, text, text),
  public.count_listings(text, text, text, text)
to anon, authenticated;
grant execute on function
  public.admin_set_arabic_verified(bigint, boolean), public.admin_set_hours(bigint, jsonb),
  public.admin_save_ad(bigint, jsonb), public.admin_set_ad_status(bigint, public.ad_status)
to authenticated;
