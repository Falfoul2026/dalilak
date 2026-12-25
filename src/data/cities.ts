// One spelling per city in every language. The data has French, Dutch and Arabic spellings mixed
// («Molenbeek-Saint-Jean», «Sint-Jans-Molenbeek», «بروكسل»); cards and filters go through here.
import type { Lang } from '../i18n/langs'
import { normalizeForSearch } from '../lib/format'
import { CITIES_ABROAD } from './citiesAbroad'
import { CITY_NAMES } from './cityNames'

export interface City { province: string; ar: string; fr: string; nl?: string; en?: string; also?: string[] }

const CITIES: City[] = [
  // Brussels region
  { province: 'brussels', ar: 'بروكسل', fr: 'Bruxelles', nl: 'Brussel', en: 'Brussels', also: ['بروكسيل', 'Bruxelles-Capitale'] },
  { province: 'brussels', ar: 'أندرلخت', fr: 'Anderlecht', also: ['اندرلخت'] },
  { province: 'brussels', ar: 'أودرغيم', fr: 'Auderghem', nl: 'Oudergem' },
  { province: 'brussels', ar: 'برخم سانت أغات', fr: 'Berchem-Sainte-Agathe', nl: 'Sint-Agatha-Berchem' },
  { province: 'brussels', ar: 'إتربيك', fr: 'Etterbeek' },
  { province: 'brussels', ar: 'إيفير', fr: 'Evere' },
  { province: 'brussels', ar: 'فوريه', fr: 'Forest', nl: 'Vorst' },
  { province: 'brussels', ar: 'غانشورن', fr: 'Ganshoren' },
  { province: 'brussels', ar: 'إكسيل', fr: 'Ixelles', nl: 'Elsene' },
  { province: 'brussels', ar: 'جيت', fr: 'Jette' },
  { province: 'brussels', ar: 'كوكلبيرغ', fr: 'Koekelberg' },
  { province: 'brussels', ar: 'مولنبيك', fr: 'Molenbeek-Saint-Jean', nl: 'Sint-Jans-Molenbeek', en: 'Molenbeek', also: ['Molenbeek', 'مولينبيك'] },
  { province: 'brussels', ar: 'سان جيل', fr: 'Saint-Gilles', nl: 'Sint-Gillis' },
  { province: 'brussels', ar: 'سان جوس', fr: 'Saint-Josse-ten-Noode', nl: 'Sint-Joost-ten-Node', en: 'Saint-Josse', also: ['Saint-Josse', 'سانت جوس'] },
  { province: 'brussels', ar: 'سخاربيك', fr: 'Schaerbeek', nl: 'Schaarbeek', also: ['سكاربيك', 'شاربيك'] },
  { province: 'brussels', ar: 'أوكل', fr: 'Uccle', nl: 'Ukkel' },
  { province: 'brussels', ar: 'واترمال بواتفورت', fr: 'Watermael-Boitsfort', nl: 'Watermaal-Bosvoorde' },
  { province: 'brussels', ar: 'وولوي سان لامبير', fr: 'Woluwe-Saint-Lambert', nl: 'Sint-Lambrechts-Woluwe' },
  { province: 'brussels', ar: 'وولوي سان بيير', fr: 'Woluwe-Saint-Pierre', nl: 'Sint-Pieters-Woluwe' },
  // Antwerp
  { province: 'antwerp', ar: 'أنتويرب', fr: 'Anvers', nl: 'Antwerpen', en: 'Antwerp', also: ['انتويربن', 'أنفرس', 'انتورب', 'أنتويربن'] },
  { province: 'antwerp', ar: 'بورخرهاوت', fr: 'Borgerhout' },
  { province: 'antwerp', ar: 'ميخلن', fr: 'Malines', nl: 'Mechelen', en: 'Mechelen' },
  { province: 'antwerp', ar: 'تورنهاوت', fr: 'Turnhout' },
  { province: 'antwerp', ar: 'لير', fr: 'Lierre', nl: 'Lier', en: 'Lier' },
  { province: 'antwerp', ar: 'بوم', fr: 'Boom' },
  // Liège
  { province: 'liege', ar: 'لييج', fr: 'Liège', nl: 'Luik', also: ['لياج', 'Liege'] },
  { province: 'liege', ar: 'آنس', fr: 'Ans' },
  { province: 'liege', ar: 'هيرستال', fr: 'Herstal' },
  { province: 'liege', ar: 'سيرين', fr: 'Seraing' },
  { province: 'liege', ar: 'فيرفييه', fr: 'Verviers' },
  { province: 'liege', ar: 'هوي', fr: 'Huy', nl: 'Hoei' },
  // Other regions
  { province: 'flemish-brabant', ar: 'لوفان', fr: 'Louvain', nl: 'Leuven', en: 'Leuven' },
  { province: 'flemish-brabant', ar: 'فيلفورد', fr: 'Vilvorde', nl: 'Vilvoorde', en: 'Vilvoorde' },
  { province: 'flemish-brabant', ar: 'هاله', fr: 'Hal', nl: 'Halle', en: 'Halle' },
  { province: 'flemish-brabant', ar: 'غريمبرغن', fr: 'Grimbergen' },
  { province: 'flemish-brabant', ar: 'زافنتم', fr: 'Zaventem' },
  { province: 'walloon-brabant', ar: 'وافر', fr: 'Wavre', nl: 'Waver' },
  { province: 'walloon-brabant', ar: 'نيفيل', fr: 'Nivelles', nl: 'Nijvel' },
  { province: 'walloon-brabant', ar: 'واترلو', fr: 'Waterloo' },
  { province: 'east-flanders', ar: 'خنت', fr: 'Gand', nl: 'Gent', en: 'Ghent', also: ['غنت', 'جنت'] },
  { province: 'east-flanders', ar: 'آلست', fr: 'Alost', nl: 'Aalst', en: 'Aalst' },
  { province: 'east-flanders', ar: 'سينت نيكلاس', fr: 'Saint-Nicolas', nl: 'Sint-Niklaas', en: 'Sint-Niklaas' },
  { province: 'east-flanders', ar: 'بيفرن', fr: 'Beveren', also: ['Beveren-Kruibeke-Zwijndrecht'] },
  { province: 'west-flanders', ar: 'بروج', fr: 'Bruges', nl: 'Brugge' },
  { province: 'west-flanders', ar: 'أوستند', fr: 'Ostende', nl: 'Oostende', en: 'Ostend' },
  { province: 'west-flanders', ar: 'كورتريك', fr: 'Courtrai', nl: 'Kortrijk', en: 'Kortrijk' },
  { province: 'west-flanders', ar: 'روسلاره', fr: 'Roulers', nl: 'Roeselare', en: 'Roeselare' },
  { province: 'limburg', ar: 'هاسلت', fr: 'Hasselt' },
  { province: 'limburg', ar: 'خنك', fr: 'Genk' },
  { province: 'hainaut', ar: 'شارلروا', fr: 'Charleroi' },
  { province: 'hainaut', ar: 'مونس', fr: 'Mons', nl: 'Bergen' },
  { province: 'hainaut', ar: 'تورنيه', fr: 'Tournai', nl: 'Doornik' },
  { province: 'hainaut', ar: 'لا لوفيير', fr: 'La Louvière' },
  { province: 'namur', ar: 'نامور', fr: 'Namur', nl: 'Namen' },
  { province: 'luxembourg', ar: 'آرلون', fr: 'Arlon', nl: 'Aarlen' },
]

const key = (s: string) => normalizeForSearch(s).replace(/[\s'’-]+/g, ' ').trim()
const INDEX = new Map<string, City>()
// Belgian cities win when a name exists twice (Halle, Bergen).
for (const c of [...CITIES, ...CITIES_ABROAD]) for (const n of [c.ar, c.fr, c.nl, c.en, ...(c.also ?? []), ...Object.values(CITY_NAMES[c.fr] ?? {})]) if (n && !INDEX.has(key(n))) INDEX.set(key(n), c)

/** The city, also from "1080 Bruxelles" or "Saint-Gilles, 1060 Bruxelles" (first known part). */
export function findCity(raw: string | null | undefined): City | null {
  if (!raw) return null
  for (const part of [raw, ...raw.split(/[,،/()]/)]) {
    const c = INDEX.get(key(part.replace(/\b\d{4}( ?[A-Z]{2}\b|\d?\b)/g, ' ')))
    if (c) return c
  }
  return null
}

/** The main city of a region (the first in the list), in the visitor's language. */
export function mainCity(region: string, lang: Lang): string {
  const c = [...CITIES, ...CITIES_ABROAD].find((x) => x.province === region)
  return c ? cityLabel(c.fr, lang) : ''
}

/** The city name to show, in the visitor's language. Unknown places keep the text as written. */
export function cityLabel(raw: string | null | undefined, lang: Lang): string {
  const c = findCity(raw)
  if (!c) return raw?.trim() ?? ''
  if (lang === 'de' || lang === 'es' || lang === 'it') return CITY_NAMES[c.fr]?.[lang] ?? c.en ?? c.fr
  return (lang === 'ar' ? c.ar : lang === 'nl' ? c.nl : lang === 'en' ? c.en : c.fr) ?? c.fr
}

/** The region of a city (same slugs as the region filter), or null when the place is unknown. */
export const provinceOfCity = (raw: string | null | undefined): string | null => findCity(raw)?.province ?? null

/** How many different cities and communes are in this list. */
export const countCities = (raws: (string | null)[]): number =>
  new Set(raws.filter((r): r is string => Boolean(r?.trim())).map((r) => findCity(r)?.fr ?? key(r))).size

/** Does this city belong to the chosen filter value (a region slug, or an unknown place as written)? */
export const inRegion = (raw: string | null, value: string | null): boolean =>
  !value || provinceOfCity(raw) === value || raw?.trim() === value

/** Places we do not know, as written: extra choices at the end of the city filter, so nothing gets lost. */
export const unknownCities = (raws: (string | null)[]): string[] =>
  [...new Set(raws.map((r) => r?.trim() ?? '').filter((r) => r && !findCity(r)))].sort((a, b) => a.localeCompare(b))
