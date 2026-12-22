// «اسأل برونو»: the visitor writes what they need in Arabic, French, Dutch or English and Bruno answers with
// matching shops, offers and pages of the app. No AI service (no cost): words are matched against lists of
// words for each category, page and region. A real AI version is possible later but costs money per question.

import { provinceOfCity } from '../data/cities'
import type { Lang } from '../i18n/langs'
import type { CountryCode } from '../data/countries'
import { countryOfRegion } from '../data/provinces'

export type BrunoPage = 'housing' | 'shops' | 'jobs' | 'market' | 'offers' | 'events' | 'guide' | 'numbers' | 'ramadan' | 'pros' | 'newcomer' | 'feedback'

export const PAGE_PATH: Record<BrunoPage, string> = {
  housing: '/housing', shops: '/shops-for-sale', jobs: '/jobs', market: '/market', offers: '/offers', events: '/events', guide: '/guide', numbers: '/numbers',
  ramadan: '/ramadan', pros: '/pros', newcomer: '/newcomer', feedback: '/feedback',
}

export interface BrunoQuery {
  category: string | null
  province: string | null
  pages: BrunoPage[]
  /** words that were not understood (a shop name, a cuisine like «سوري»…): a text search, tried first with the category */
  rest: string
}

/** Lower case, no accents, no Arabic diacritics/tatweel, one form for alef/teh marbuta/yeh. */
export function normalize(s: string): string {
  return s.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim()
}

// Word stems: a word matches when it equals a stem, or starts with a stem of 4 letters or more.
const CATEGORY_WORDS: Record<string, string[]> = {
  food: ['مطعم', 'مطاعم', 'اكل', 'اكله', 'شاورما', 'فلافل', 'منسف', 'مقلوبه', 'مشاوي', 'كباب', 'بيتزا', 'برغر', 'فطور', 'غدا', 'عشا', 'جوعان', 'سندويش', 'مندي', 'كبسه',
    'restaurant', 'resto', 'manger', 'food', 'eat', 'shawarma', 'shoarma', 'falafel', 'kebab', 'snack', 'pizza', 'burger', 'eten', 'dinner', 'lunch', 'diner', 'dejeuner'],
  meat: ['لحم', 'لحمه', 'ملحمه', 'ملاحم', 'لحام', 'حلال', 'سوبرماركت', 'ماركت', 'بقاله', 'دجاج', 'جاج', 'خضره', 'خضار', 'بهارات',
    'boucherie', 'halal', 'viande', 'supermarche', 'epicerie', 'slager', 'slagerij', 'supermarkt', 'butcher', 'grocery', 'meat', 'vlees', 'market'],
  sweets: ['حلو', 'حلويات', 'كنافه', 'بقلاوه', 'كيك', 'كاتو', 'معمول', 'بوظه', 'patisserie', 'gateau', 'baklava', 'sweets', 'cake', 'dessert', 'gebak', 'taart', 'knafeh', 'kunafa'],
  cloth: ['لبس', 'ملابس', 'تياب', 'حجاب', 'عبايه', 'فستان', 'قفطان', 'جلابيه', 'عرس', 'vetement', 'robe', 'abaya', 'kleding', 'kleren', 'clothes', 'dress', 'hijab', 'caftan', 'kaftan'],
  beauty: ['حلاق', 'حلاقه', 'صالون', 'تجميل', 'كوافير', 'شعر', 'مكياج', 'ذقن', 'دقن', 'barber', 'barbier', 'coiffeur', 'coiffure', 'kapper', 'salon', 'beaute', 'hair', 'kapsalon', 'makeup'],
  doc: ['دكتور', 'دكتوره', 'طبيب', 'طبيبه', 'عياده', 'اسنان', 'سنان', 'صيدليه', 'مستشفى', 'مريض', 'medecin', 'docteur', 'dentiste', 'arts', 'tandarts', 'huisarts', 'doctor', 'dentist', 'clinic', 'dokter', 'pharmacie', 'apotheek'],
  legal: ['محامي', 'محاميه', 'مترجم', 'ترجمه', 'محكمه', 'لجوء', 'لم شمل', 'avocat', 'traducteur', 'traduction', 'advocaat', 'vertaler', 'vertaling', 'lawyer', 'translator', 'translation', 'asile', 'asiel', 'asylum'],
  travel: ['سفر', 'طيران', 'تذكره', 'تذاكر', 'تحويل', 'مصاري', 'حواله', 'فيزا', 'voyage', 'billet', 'agence', 'reis', 'reisbureau', 'travel', 'ticket', 'flight', 'vol', 'vlucht', 'visa', 'transfert'],
  shipping: ['شحن', 'نقل', 'عفش', 'اثاث', 'شحنه', 'طرد', 'demenagement', 'transport', 'colis', 'verhuis', 'verhuizen', 'verzending', 'shipping', 'moving', 'cargo', 'pakket'],
  edu: ['جامع', 'مسجد', 'جمعيه', 'مدرسه', 'قران', 'تعليم', 'دروس', 'mosquee', 'association', 'moskee', 'vereniging', 'mosque', 'ecole', 'school', 'cours'],
}

const PAGE_WORDS: Record<BrunoPage, string[]> = {
  housing: ['سكن', 'بيت', 'شقه', 'غرفه', 'ايجار', 'اجار', 'استوديو', 'logement', 'appartement', 'chambre', 'louer', 'location', 'kot', 'studio', 'woning', 'kamer', 'huren', 'huis',
    'housing', 'flat', 'room', 'rent', 'apartment'],
  // «محل» alone is any shop: only phrases and clear words lead here
  shops: ['محل للبيع', 'محلات للبيع', 'مطعم للبيع', 'مطاعم للبيع', 'ابيع محل', 'ابيع مطعم', 'بيع محل', 'بيع مطعم', 'اشتري محل', 'اشتري مطعم', 'للتسليم', 'a remettre', 'repreneur', 'fonds de commerce', 'over te nemen', 'overname', 'overnemen',
    'business for sale', 'shop for sale', 'restaurant for sale', 'sell my shop', 'sell my restaurant', 'sell my business'],
  jobs: ['شغل', 'وظيفه', 'وظايف', 'وظائف', 'عمل', 'موظف', 'emploi', 'travail', 'job', 'boulot', 'werk', 'vacature', 'work'],
  market: ['بيع', 'ابيع', 'شراء', 'اشتري', 'مستعمل', 'سياره', 'اغراض', 'vendre', 'acheter', 'occasion', 'voiture', 'verkopen', 'kopen', 'tweedehands', 'auto', 'sell', 'buy', 'used', 'car'],
  offers: ['عرض', 'عروض', 'خصم', 'خصومات', 'تخفيض', 'تنزيلات', 'promo', 'reduction', 'offre', 'solde', 'korting', 'aanbieding', 'discount', 'deal', 'offer', 'sale'],
  events: ['فعاليه', 'فعاليات', 'حفله', 'عزومه', 'عزومات', 'evenement', 'fete', 'soiree', 'event', 'party', 'feest'],
  guide: ['اوراق', 'معامله', 'معاملات', 'بلديه', 'كومين', 'تسجيل', 'اقامه', 'موتويل', 'رخصه', 'سواقه', 'papiers', 'commune', 'mutuelle', 'cpas', 'ocmw', 'permis', 'gemeente', 'rijbewijs',
    'papers', 'documents', 'licence', 'license', 'residence', 'verblijf', 'ziekenfonds'],
  numbers: ['طوارئ', 'اسعاف', 'شرطه', 'بوليس', 'ارقام', 'urgence', 'police', 'ambulance', 'pompiers', 'noodnummer', 'politie', 'emergency', 'numbers', 'nummers', 'numeros'],
  ramadan: ['رمضان', 'افطار', 'امساكيه', 'سحور', 'iftar', 'ramadan', 'ramadhan', 'suhoor'],
  newcomer: ['جديد', 'وصلت', 'واصل', 'لاجي', 'لجوء', 'قادم', 'nouveau', 'nouvelle', 'arrive', 'arrivee', 'nieuwkomer', 'nieuw', 'aangekomen', 'newcomer', 'arrived', 'new', 'refugee', 'refugie', 'vluchteling'],
  pros: ['اختصاصي', 'مهني', 'معلم', 'صنايعي', 'سباك', 'كهربجي', 'كهربائي', 'دهان', 'ميكانيكي', 'plombier', 'electricien', 'peintre', 'mecanicien', 'loodgieter', 'elektricien', 'schilder',
    'plumber', 'electrician', 'painter', 'mechanic'],
  feedback: ['ملاحظه', 'ملاحظات', 'اقتراح', 'اقتراحات', 'شكوى', 'شكوي', 'مشكله', 'feedback', 'suggestion', 'remarque', 'reclamation', 'opmerking', 'suggestie', 'klacht', 'complaint'],
}

const PROVINCE_WORDS: Record<string, string[]> = {
  brussels: ['بروكسل', 'بروكسيل', 'bruxelles', 'brussel', 'brussels', 'schaerbeek', 'anderlecht', 'molenbeek', 'ixelles', 'elsene', 'schaarbeek', 'شاربيك', 'اندرلخت', 'مولنبيك'],
  antwerp: ['انتويرب', 'انتورب', 'انفرس', 'انتفيربن', 'antwerpen', 'anvers', 'antwerp'],
  liege: ['لياج', 'لييج', 'لييغ', 'liege', 'luik'],
  'east-flanders': ['غنت', 'خنت', 'جنت', 'gent', 'gand', 'ghent'],
  'west-flanders': ['بروج', 'brugge', 'bruges', 'oostende', 'ostende'],
  'flemish-brabant': ['لوفان', 'لوفين', 'leuven', 'louvain'],
  'walloon-brabant': ['wavre', 'waver', 'nivelles'],
  limburg: ['hasselt', 'genk', 'limburg', 'limbourg'],
  hainaut: ['شارلروا', 'مونس', 'charleroi', 'mons', 'bergen', 'hainaut', 'henegouwen'],
  namur: ['نامور', 'namur', 'namen'],
  luxembourg: ['arlon', 'aarlen'],
}

// Words that carry no meaning for the search ("I want", "where", "in"…).
const STOP = new Set(['بدي', 'بدنا', 'ابغى', 'اريد', 'عايز', 'وين', 'فين', 'في', 'ب', 'من', 'على', 'عن', 'شي', 'اي', 'محل', 'محلات', 'مكان', 'احسن', 'افضل', 'منيح', 'قريب', 'ابحث', 'دور', 'لي', 'الي', 'اللي', 'هل', 'يوجد', 'كيف', 'شو', 'ممكن', 'لو', 'سمحت', 'مرحبا', 'هلا', 'اهلا', 'برونو', 'عربي', 'عربيه', 
  'je', 'cherche', 'veux', 'voudrais', 'un', 'une', 'des', 'le', 'la', 'les', 'du', 'de', 'a', 'au', 'aux', 'en', 'ou', 'bon', 'bonne', 'meilleur', 'pres', 'arabe', 'svp', 'bonjour', 'pour', 'et',
  'ik', 'zoek', 'wil', 'een', 'het', 'de', 'in', 'waar', 'goed', 'goede', 'beste', 'arabisch', 'arabische', 'hallo', 'voor', 'en', 'met',
  'i', 'need', 'want', 'looking', 'for', 'an', 'the', 'where', 'is', 'good', 'best', 'near', 'arabic', 'arab', 'please', 'hi', 'hello', 'find', 'me', 'and', 'with', 'to', 'some',
  'bruno'])

/** Arabic words carry prefixes (و، ب، ل، ال، بال، لل…): try the word without them. */
function variants(w: string): string[] {
  const out = [w]
  if (/^[\u0600-\u06FF]/.test(w)) {
    for (const p of ['وبال', 'وال', 'بال', 'لل', 'ال', 'و', 'ب', 'ل', 'ف']) if (w.startsWith(p) && w.length - p.length >= 2) out.push(w.slice(p.length))
  }
  return out
}

const hit = (word: string, stems: string[]) =>
  variants(word).some((v) => stems.some((s) => v === s || (s.length >= 4 && v.startsWith(s))))

/** Written for Belgium only: not offered in another country. */
const BELGIAN_PAGES: BrunoPage[] = ['guide', 'numbers', 'ramadan', 'newcomer']
/** Offered in the Arabic interface only (see `hasSettlingPages`). */
const SETTLING_PAGES: BrunoPage[] = ['guide', 'newcomer']

/** The region of a city abroad («باريس», "Berlin"), only in the visitor's country, so "nice" is a city in France only. */
function regionAbroad(word: string, country: CountryCode): string | null {
  for (const v of variants(word)) {
    const p = provinceOfCity(v)
    if (p && countryOfRegion(p) === country) return p
  }
  return null
}

export function understand(text: string, country: CountryCode = 'BE', lang: Lang = 'ar'): BrunoQuery {
  const belgian = country === 'BE'
  const norm = normalize(text)
  const words = norm.split(' ').filter(Boolean)
  let category: string | null = null
  let province: string | null = null
  const pages: BrunoPage[] = []
  const rest: string[] = []
  // two-word phrases first (e.g. "لم شمل")
  const phrase = (stems: string[]) => stems.some((s) => s.includes(' ') && norm.includes(s))
  for (const [c, stems] of Object.entries(CATEGORY_WORDS)) if (!category && phrase(stems)) category = c
  for (const [p, stems] of Object.entries(PAGE_WORDS) as [BrunoPage, string[]][]) if (phrase(stems)) pages.push(p)
  for (const w of words) {
    const abroad = belgian ? null : regionAbroad(w, country)
    if (abroad) { province ??= abroad; continue }
    let used = false
    for (const [c, stems] of Object.entries(CATEGORY_WORDS)) if (hit(w, stems)) { category ??= c; used = true; break }
    for (const [p, stems] of Object.entries(PAGE_WORDS) as [BrunoPage, string[]][]) if (hit(w, stems)) { if (!pages.includes(p)) pages.push(p); used = true }
    if (belgian) for (const [p, stems] of Object.entries(PROVINCE_WORDS)) if (hit(w, stems)) { province ??= p; used = true; break }
    if (!used && !variants(w).some((v) => STOP.has(v)) && w.length > 1) rest.push(w)
  }
  return { category, province, pages: pages.filter((p) => (belgian || !BELGIAN_PAGES.includes(p)) && (lang === 'ar' || !SETTLING_PAGES.includes(p))), rest: rest.join(' ') }
}
