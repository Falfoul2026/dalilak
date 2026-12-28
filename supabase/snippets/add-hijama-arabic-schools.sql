-- Hijama places and Arabic lessons (tester feedback, 24 Dec 2026). Not featured.
-- Supabase → SQL Editor → paste → Run. Safe to run more than once: a place whose name or phone already exists is not added again.
-- Every place was checked on 25 Dec 2026 on the page named in "source page". Hijama: only places whose page names a nurse or a
-- physiotherapist, because wet cupping cuts the skin. Arabic is not confirmed by phone → the app shows «اتصل وتأكد من العربية».
with places(name, category, type_label, province, city, address, phone, website, languages, status, description) as (values
  -- source page: https://hijama-bruxelles.be/fr
  ('Hijama Bruxelles', 'doc', 'حجامة', 'brussels', 'Berchem-Sainte-Agathe', 'Avenue de la Basilique 115, 1082 Berchem-Sainte-Agathe', '+32 471 69 85 22',
   'https://hijama-bruxelles.be/fr', '{}', 'active', jsonb_build_object(
    'ar', 'حجامة للنساء فقط، بتعملها ممرضة مجازة. بالموعد فقط.', 'fr', 'Hijama pour femmes uniquement, par une infirmière diplômée. Sur rendez-vous.',
    'nl', 'Hijama, enkel voor vrouwen, door een gediplomeerde verpleegkundige. Op afspraak.', 'en', 'Hijama for women only, by a qualified nurse. By appointment.')),
  -- source page: https://centrelesjasmins.be/en/praticien/infirmieres-specialisees
  ('Centre Médical Les Jasmins', 'doc', 'حجامة', 'brussels', 'Anderlecht', 'Rue Émile Carpentier 59, 1070 Anderlecht', '+32 2 414 28 13',
   'https://centrelesjasmins.be', '{fr,ar}', 'active', jsonb_build_object(
    'ar', 'مركز طبي فيه حجامة على إيد ممرضات متخصصات.', 'fr', 'Centre médical : hijama par des infirmières spécialisées.',
    'nl', 'Medisch centrum: hijama door gespecialiseerde verpleegkundigen.', 'en', 'Medical centre: hijama by specialised nurses.')),
  -- source page: https://progenda.be/calendars/mountassir-adam-kinesitherapeute-bruxelles
  ('Adam Mountassir', 'doc', 'حجامة', 'brussels', 'Bruxelles', 'Rue François Vekemans 151, 1120 Bruxelles', '+32 2 268 49 99',
   null, '{ar,fr,nl,en,it}', 'active', jsonb_build_object(
    'ar', 'معالج فيزيائي (كينيه) بيعمل كمان حجامة.', 'fr', 'Kinésithérapeute, propose aussi la hijama (cupping).',
    'nl', 'Kinesitherapeut, biedt ook hijama (cupping) aan.', 'en', 'Physiotherapist who also offers hijama (cupping).')),
  -- source page: https://www.hayatesthetic.be/fr/hijama
  ('Hayat Esthetic', 'doc', 'حجامة', 'liege', 'Dison', 'Rue de Renoupré 58, 4821 Andrimont', '+32 488 60 78 17',
   'https://www.hayatesthetic.be/fr/hijama', '{}', 'active', jsonb_build_object(
    'ar', 'حجامة عند ممرضة تجميل وعافية، قرب فيرفييه. بالموعد.', 'fr', 'Hijama par une infirmière esthétique et bien-être, près de Verviers. Sur rendez-vous.',
    'nl', 'Hijama door een verpleegkundige (esthetiek en welzijn), bij Verviers. Op afspraak.', 'en', 'Hijama by an aesthetic and wellness nurse, near Verviers. By appointment.')),
  -- source page: https://assabil.be/ (no phone on it)
  ('École arabe Assabil', 'edu', 'تعليم العربي', 'brussels', 'Molenbeek-Saint-Jean', 'Chaussée de Merchtem 14, 1080 Molenbeek-Saint-Jean', null,
   'https://assabil.be', '{ar}', 'active', jsonb_build_object(
    'ar', 'تعليم اللغة العربية والقرآن الكريم والتربية الإسلامية.', 'fr', 'Cours d’arabe, de Coran et de religion islamique.',
    'nl', 'Lessen Arabisch, Koran en islamitische godsdienst.', 'en', 'Arabic, Quran and Islamic religion lessons.')),
  -- source page: https://www.acbb.be/services/ecole-arabe/
  ('École arabe ACBB', 'edu', 'تعليم العربي', 'brussels', 'Bruxelles', 'Rue d''Anderlecht 146, 1000 Bruxelles', '+32 2 502 92 34',
   'https://www.acbb.be/services/ecole-arabe/', '{ar}', 'active', jsonb_build_object(
    'ar', 'دروس عربي وقرآن للأولاد من عمر 6 سنين، السبت والأحد.', 'fr', 'Cours d’arabe et de Coran pour enfants dès 6 ans, le week-end.',
    'nl', 'Lessen Arabisch en Koran voor kinderen vanaf 6 jaar, in het weekend.', 'en', 'Arabic and Quran lessons for children from age 6, at weekends.')),
  -- source page: https://www.markaz-al-forqane.be/
  ('Markaz Al-Forqane', 'edu', 'تعليم العربي', 'brussels', 'Molenbeek-Saint-Jean', 'Rue de Menin 13, 1080 Molenbeek-Saint-Jean', '+32 498 62 37 03',
   'https://www.markaz-al-forqane.be', '{ar}', 'active', jsonb_build_object(
    'ar', 'دروس عربي للكبار، مبتدئين ومتقدمين، وتحفيظ قرآن.', 'fr', 'Cours d’arabe pour adultes, débutants et avancés, et mémorisation du Coran.',
    'nl', 'Lessen Arabisch voor volwassenen, beginners en gevorderden, en Koran.', 'en', 'Arabic lessons for adults, beginners and advanced, and Quran memorisation.')),
  -- source page: https://aiephaf.be/nos-activites/les-cours/
  ('AIEPHAF', 'edu', 'تعليم العربي', 'brussels', 'Schaerbeek', 'Chaussée de Helmet 289, 1030 Schaerbeek', '+32 488 48 25 69',
   'https://aiephaf.be', '{ar}', 'active', jsonb_build_object(
    'ar', 'دروس عربي للنساء والرجال وللأولاد من عمر 4 سنين.', 'fr', 'Cours d’arabe pour femmes, hommes et enfants dès 4 ans.',
    'nl', 'Lessen Arabisch voor vrouwen, mannen en kinderen vanaf 4 jaar.', 'en', 'Arabic lessons for women, men and children from age 4.')),
  -- source page: https://www.moskee-youssef.be/nl/arabische-lessen/ (phone: Overture Maps, Dec 2026)
  ('Madrassat Youssef – مدرسة يوسف', 'edu', 'تعليم العربي', 'flemish-brabant', 'Machelen', 'Oude Haachtsesteenweg 78, 1831 Diegem', '+32 465 46 21 92',
   'https://www.moskee-youssef.be/nl/arabische-lessen/', '{ar}', 'active', jsonb_build_object(
    'ar', 'دروس عربي وقرآن وتربية إسلامية من عمر 5 إلى 21 سنة.', 'fr', 'Cours d’arabe, de Coran et d’éducation islamique, de 5 à 21 ans.',
    'nl', 'Lessen Arabisch, Koran en islamitische opvoeding, van 5 tot 21 jaar.', 'en', 'Arabic, Quran and Islamic education, ages 5 to 21.')),
  -- source page: https://b.larenaissance.eu/
  ('ASBL La Renaissance (Jumet)', 'edu', 'تعليم العربي', 'hainaut', 'Charleroi', 'Rue Jean-Baptiste Ledoux 23A, 6040 Jumet', '+32 486 85 95 44',
   'https://b.larenaissance.eu', '{ar}', 'active', jsonb_build_object(
    'ar', 'دروس عربي للأولاد يوم الأحد.', 'fr', 'Cours d’arabe pour enfants le dimanche.',
    'nl', 'Lessen Arabisch voor kinderen op zondag.', 'en', 'Arabic lessons for children on Sundays.')),
  -- The place the tester named («Beiti à Saint-Gilles»), most likely Beit asbl. Its own site could not be read; address and phone come from
  -- Overture Maps (Nov 2026). HIDDEN until Yousef calls it and shows it from /admin.
  ('Beit asbl', 'edu', 'تعليم العربي', 'brussels', 'Saint-Gilles', 'Rue de Mérode 260, 1060 Saint-Gilles', '+32 493 93 89 12',
   'http://www.beitasbl.be', '{ar}', 'hidden', jsonb_build_object(
    'ar', 'مركز ثقافي ودروس لغة عربية.', 'fr', 'Centre culturel et cours d’arabe.',
    'nl', 'Cultureel centrum en lessen Arabisch.', 'en', 'Cultural centre and Arabic lessons.'))
)
insert into public.listings (slug, name, category, type_label, province, city, address, phone, website, languages, language_verified, status, source, description)
select public.unique_slug(p.name, p.city), p.name, p.category, p.type_label, p.province, p.city, p.address, p.phone, p.website,
       p.languages::text[], false, p.status::public.listing_status, 'admin', p.description
  from places p
 where not exists (
   select 1 from public.listings l
    where lower(l.name) = lower(p.name)
       or (p.phone is not null and right(regexp_replace(coalesce(l.phone, ''), '[^0-9]', '', 'g'), 8) = right(regexp_replace(p.phone, '[^0-9]', '', 'g'), 8)));

-- Two places already in the app give Arabic lessons (asblarrisala.com, arabe-culture.com). Changed only while they still have the imported label.
update public.listings set type_label = 'تعليم العربي'
 where (id, type_label) in ((223, 'جمعية أو مدرسة'), (228, 'جمعية'));

select id, name, type_label, city, phone, status from public.listings where type_label in ('حجامة', 'تعليم العربي') order by type_label, id;
