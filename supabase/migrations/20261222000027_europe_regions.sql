-- Dalilak – 0027: France, Germany, the Netherlands, Spain and Italy next to Belgium (Yousef, 22 Dec 2026).
--  * Their regions, so shops can be added there before the country opens.
--  * The admin opens or closes a country in /admin/countries (no new app version needed). Only Belgium is open now.
-- Run once in the Supabase SQL editor (safe to run again: an open country stays open).

insert into public.countries (code, name_ar, name_fr, name_nl, name_en, flag, is_active, sort_order) values
  ('ES', 'إسبانيا', 'Espagne', 'Spanje', 'Spain', '🇪🇸', false, 5),
  ('IT', 'إيطاليا', 'Italie',  'Italië', 'Italy', '🇮🇹', false, 6)
on conflict (code) do nothing;
update public.countries c set sort_order = v.n
  from (values ('BE', 1), ('FR', 2), ('DE', 3), ('NL', 4), ('ES', 5), ('IT', 6), ('LU', 20)) as v(code, n)
 where c.code = v.code;

insert into public.provinces (slug, country, name_ar, name_fr, name_nl, name_en, sort_order) values
  ('nl-noord-holland', 'NL', 'شمال هولندا', 'Hollande-Septentrionale', 'Noord-Holland', 'North Holland', 301),
  ('nl-zuid-holland', 'NL', 'جنوب هولندا', 'Hollande-Méridionale', 'Zuid-Holland', 'South Holland', 302),
  ('nl-utrecht', 'NL', 'أوتريخت', 'Utrecht', 'Utrecht', 'Utrecht', 303),
  ('nl-noord-brabant', 'NL', 'شمال برابانت', 'Brabant-Septentrional', 'Noord-Brabant', 'North Brabant', 304),
  ('nl-gelderland', 'NL', 'خيلدرلاند', 'Gueldre', 'Gelderland', 'Gelderland', 305),
  ('nl-limburg', 'NL', 'ليمبورخ الهولندية', 'Limbourg néerlandais', 'Nederlands-Limburg', 'Dutch Limburg', 306),
  ('nl-overijssel', 'NL', 'أوفرايسل', 'Overijssel', 'Overijssel', 'Overijssel', 307),
  ('nl-flevoland', 'NL', 'فليفولاند', 'Flevoland', 'Flevoland', 'Flevoland', 308),
  ('nl-groningen', 'NL', 'خرونينغن', 'Groningue', 'Groningen', 'Groningen', 309),
  ('nl-friesland', 'NL', 'فريزلاند', 'Frise', 'Friesland', 'Friesland', 310),
  ('nl-drenthe', 'NL', 'درنته', 'Drenthe', 'Drenthe', 'Drenthe', 311),
  ('nl-zeeland', 'NL', 'زيلاند', 'Zélande', 'Zeeland', 'Zeeland', 312),
  ('fr-ile-de-france', 'FR', 'إيل دو فرانس', 'Île-de-France', 'Île-de-France', 'Île-de-France', 101),
  ('fr-provence-alpes-cote-dazur', 'FR', 'بروفانس ألب كوت دازور', 'Provence-Alpes-Côte d’Azur', 'Provence-Alpes-Côte d’Azur', 'Provence-Alpes-Côte d’Azur', 102),
  ('fr-auvergne-rhone-alpes', 'FR', 'أوفيرن رون ألب', 'Auvergne-Rhône-Alpes', 'Auvergne-Rhône-Alpes', 'Auvergne-Rhône-Alpes', 103),
  ('fr-hauts-de-france', 'FR', 'أو دو فرانس', 'Hauts-de-France', 'Hauts-de-France', 'Hauts-de-France', 104),
  ('fr-occitanie', 'FR', 'أوكسيتاني', 'Occitanie', 'Occitanië', 'Occitanie', 105),
  ('fr-grand-est', 'FR', 'غراند إست', 'Grand Est', 'Grand Est', 'Grand Est', 106),
  ('fr-nouvelle-aquitaine', 'FR', 'نوفيل أكيتين', 'Nouvelle-Aquitaine', 'Nouvelle-Aquitaine', 'Nouvelle-Aquitaine', 107),
  ('fr-pays-de-la-loire', 'FR', 'بايي دو لا لوار', 'Pays de la Loire', 'Pays de la Loire', 'Pays de la Loire', 108),
  ('fr-normandie', 'FR', 'نورماندي', 'Normandie', 'Normandië', 'Normandy', 109),
  ('fr-bretagne', 'FR', 'بريتاني', 'Bretagne', 'Bretagne', 'Brittany', 110),
  ('fr-centre-val-de-loire', 'FR', 'سنتر فال دو لوار', 'Centre-Val de Loire', 'Centre-Val de Loire', 'Centre-Val de Loire', 111),
  ('fr-bourgogne-franche-comte', 'FR', 'بورغون فرانش كونتيه', 'Bourgogne-Franche-Comté', 'Bourgogne-Franche-Comté', 'Bourgogne-Franche-Comté', 112),
  ('fr-corse', 'FR', 'كورسيكا', 'Corse', 'Corsica', 'Corsica', 113),
  ('de-berlin', 'DE', 'برلين', 'Berlin', 'Berlijn', 'Berlin', 201),
  ('de-nordrhein-westfalen', 'DE', 'شمال الراين وستفاليا', 'Rhénanie-du-Nord-Westphalie', 'Noordrijn-Westfalen', 'North Rhine-Westphalia', 202),
  ('de-hessen', 'DE', 'هيسن', 'Hesse', 'Hessen', 'Hesse', 203),
  ('de-hamburg', 'DE', 'هامبورغ', 'Hambourg', 'Hamburg', 'Hamburg', 204),
  ('de-bayern', 'DE', 'بافاريا', 'Bavière', 'Beieren', 'Bavaria', 205),
  ('de-baden-wuerttemberg', 'DE', 'بادن فورتمبيرغ', 'Bade-Wurtemberg', 'Baden-Württemberg', 'Baden-Württemberg', 206),
  ('de-niedersachsen', 'DE', 'سكسونيا السفلى', 'Basse-Saxe', 'Nedersaksen', 'Lower Saxony', 207),
  ('de-bremen', 'DE', 'بريمن', 'Brême', 'Bremen', 'Bremen', 208),
  ('de-sachsen', 'DE', 'سكسونيا', 'Saxe', 'Saksen', 'Saxony', 209),
  ('de-rheinland-pfalz', 'DE', 'راينلاند بفالتس', 'Rhénanie-Palatinat', 'Rijnland-Palts', 'Rhineland-Palatinate', 210),
  ('de-schleswig-holstein', 'DE', 'شليسفيغ هولشتاين', 'Schleswig-Holstein', 'Sleeswijk-Holstein', 'Schleswig-Holstein', 211),
  ('de-saarland', 'DE', 'زارلاند', 'Sarre', 'Saarland', 'Saarland', 212),
  ('de-brandenburg', 'DE', 'براندنبورغ', 'Brandebourg', 'Brandenburg', 'Brandenburg', 213),
  ('de-sachsen-anhalt', 'DE', 'سكسونيا أنهالت', 'Saxe-Anhalt', 'Saksen-Anhalt', 'Saxony-Anhalt', 214),
  ('de-thueringen', 'DE', 'تورينغن', 'Thuringe', 'Thüringen', 'Thuringia', 215),
  ('de-mecklenburg-vorpommern', 'DE', 'مكلنبورغ فوربومرن', 'Mecklembourg-Poméranie-Occidentale', 'Mecklenburg-Voor-Pommeren', 'Mecklenburg-Western Pomerania', 216),
  ('es-madrid', 'ES', 'منطقة مدريد', 'Communauté de Madrid', 'Regio Madrid', 'Community of Madrid', 401),
  ('es-cataluna', 'ES', 'كتالونيا', 'Catalogne', 'Catalonië', 'Catalonia', 402),
  ('es-andalucia', 'ES', 'الأندلس', 'Andalousie', 'Andalusië', 'Andalusia', 403),
  ('es-valencia', 'ES', 'منطقة فالنسيا', 'Communauté valencienne', 'Regio Valencia', 'Valencian Community', 404),
  ('es-murcia', 'ES', 'منطقة مورسيا', 'Région de Murcie', 'Regio Murcia', 'Region of Murcia', 405),
  ('es-pais-vasco', 'ES', 'إقليم الباسك', 'Pays basque', 'Baskenland', 'Basque Country', 406),
  ('es-canarias', 'ES', 'جزر الكناري', 'Îles Canaries', 'Canarische Eilanden', 'Canary Islands', 407),
  ('es-baleares', 'ES', 'جزر البليار', 'Îles Baléares', 'Balearen', 'Balearic Islands', 408),
  ('es-aragon', 'ES', 'أراغون', 'Aragon', 'Aragón', 'Aragon', 409),
  ('es-castilla-la-mancha', 'ES', 'كاستيا لا مانشا', 'Castille-La Manche', 'Castilië-La Mancha', 'Castilla–La Mancha', 410),
  ('es-castilla-y-leon', 'ES', 'كاستيا وليون', 'Castille-et-León', 'Castilië en León', 'Castile and León', 411),
  ('es-galicia', 'ES', 'غاليسيا', 'Galice', 'Galicië', 'Galicia', 412),
  ('es-navarra', 'ES', 'نافارا', 'Navarre', 'Navarra', 'Navarre', 413),
  ('es-asturias', 'ES', 'أستورياس', 'Asturies', 'Asturië', 'Asturias', 414),
  ('es-cantabria', 'ES', 'كانتابريا', 'Cantabrie', 'Cantabrië', 'Cantabria', 415),
  ('es-extremadura', 'ES', 'إكستريمادورا', 'Estrémadure', 'Extremadura', 'Extremadura', 416),
  ('es-la-rioja', 'ES', 'لا ريوخا', 'La Rioja', 'La Rioja', 'La Rioja', 417),
  ('es-ceuta', 'ES', 'سبتة', 'Ceuta', 'Ceuta', 'Ceuta', 418),
  ('es-melilla', 'ES', 'مليلية', 'Melilla', 'Melilla', 'Melilla', 419),
  ('it-lombardia', 'IT', 'لومبارديا', 'Lombardie', 'Lombardije', 'Lombardy', 501),
  ('it-lazio', 'IT', 'لاتسيو', 'Latium', 'Lazio', 'Lazio', 502),
  ('it-piemonte', 'IT', 'بييمونتي', 'Piémont', 'Piëmont', 'Piedmont', 503),
  ('it-emilia-romagna', 'IT', 'إميليا رومانيا', 'Émilie-Romagne', 'Emilia-Romagna', 'Emilia-Romagna', 504),
  ('it-veneto', 'IT', 'فينيتو', 'Vénétie', 'Veneto', 'Veneto', 505),
  ('it-toscana', 'IT', 'توسكانا', 'Toscane', 'Toscane', 'Tuscany', 506),
  ('it-campania', 'IT', 'كامبانيا', 'Campanie', 'Campanië', 'Campania', 507),
  ('it-liguria', 'IT', 'ليغوريا', 'Ligurie', 'Ligurië', 'Liguria', 508),
  ('it-sicilia', 'IT', 'صقلية', 'Sicile', 'Sicilië', 'Sicily', 509),
  ('it-puglia', 'IT', 'بوليا', 'Pouilles', 'Apulië', 'Apulia', 510),
  ('it-friuli-venezia-giulia', 'IT', 'فريولي فينيتسيا جوليا', 'Frioul-Vénétie Julienne', 'Friuli-Venezia Giulia', 'Friuli-Venezia Giulia', 511),
  ('it-trentino-alto-adige', 'IT', 'ترينتينو ألتو أديجي', 'Trentin-Haut-Adige', 'Trentino-Zuid-Tirol', 'Trentino-South Tyrol', 512),
  ('it-marche', 'IT', 'ماركي', 'Marches', 'Marche', 'Marche', 513),
  ('it-umbria', 'IT', 'أومبريا', 'Ombrie', 'Umbrië', 'Umbria', 514),
  ('it-abruzzo', 'IT', 'أبروتسو', 'Abruzzes', 'Abruzzen', 'Abruzzo', 515),
  ('it-calabria', 'IT', 'كالابريا', 'Calabre', 'Calabrië', 'Calabria', 516),
  ('it-sardegna', 'IT', 'سردينيا', 'Sardaigne', 'Sardinië', 'Sardinia', 517),
  ('it-basilicata', 'IT', 'بازيليكاتا', 'Basilicate', 'Basilicata', 'Basilicata', 518),
  ('it-molise', 'IT', 'موليزي', 'Molise', 'Molise', 'Molise', 519),
  ('it-valle-daosta', 'IT', 'وادي أوستا', 'Vallée d’Aoste', 'Valle d’Aosta', 'Aosta Valley', 520)
on conflict (slug) do update set
  country = excluded.country, name_ar = excluded.name_ar, name_fr = excluded.name_fr, name_nl = excluded.name_nl,
  name_en = excluded.name_en, sort_order = excluded.sort_order;

/* Opens a country for visitors, or closes it again. Belgium stays open, and a country needs regions first. */
create or replace function public.admin_set_country_active(p_code text, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if p_active is null then raise exception 'bad_value'; end if;
  if p_code = 'BE' and not p_active then raise exception 'belgium_stays_open'; end if;
  if not exists (select 1 from public.provinces where country = p_code) then raise exception 'no_regions'; end if;
  update public.countries set is_active = p_active where code = p_code;
end $$;

revoke execute on function public.admin_set_country_active(text, boolean) from public, anon, authenticated;
grant execute on function public.admin_set_country_active(text, boolean) to authenticated;
