// «اسأل برونو»: the visitor writes what they need and Bruno answers with matching shops, offers and pages of the app.
// No AI service (no cost): words are matched against the lists in `src/data/askBrunoWords.ts`. A real AI version is
// possible later but costs money per question.
//   understand(): question → what is wanted (kinds of places, place, other words, pages)
//   pickPlaces(): the places that really are that, never look-alikes; it says so when it had to widen the search

import { cityLabel, findCity, mainCity, type City } from '../data/cities'
import type { Lang } from '../i18n/langs'
import type { CountryCode } from '../data/countries'
import { countryOfRegion } from '../data/provinces'
import {
  AMBIGUOUS_CITIES, COMMUNE_POSTCODES, COMMUNE_WORDS, KINDS, PAGE_WORDS, PLACE_PREPOSITIONS, PROVINCE_WORDS, STOP_WORDS, TRAITS, type KindId,
} from '../data/askBrunoWords'

export type { KindId }
export type BrunoPage = 'housing' | 'shops' | 'jobs' | 'market' | 'offers' | 'events' | 'guide' | 'numbers' | 'ramadan' | 'pros' | 'newcomer' | 'feedback'

export const PAGE_PATH: Record<BrunoPage, string> = {
  housing: '/housing', shops: '/shops-for-sale', jobs: '/jobs', market: '/market', offers: '/offers', events: '/events', guide: '/guide', numbers: '/numbers',
  ramadan: '/ramadan', pros: '/pros', newcomer: '/newcomer', feedback: '/feedback',
}

/** A word that is not a kind, a place or a page: a shop name, «سوري», «شاورما»… */
export interface BrunoWord { norm: string; raw: string }

export interface BrunoQuery {
  /** what is looked for; several when the question names several («محاسب أو محامي») */
  kinds: KindId[]
  /** category of the first kind */
  category: string | null
  province: string | null
  /** a town or commune inside the region («مولنبيك»), when it is not the region's main city */
  city: string | null
  pages: BrunoPage[]
  /** the pages are only a guess from a weak word («بيت» may be part of a shop name) */
  weakPages: boolean
  words: BrunoWord[]
  /** the same words as one text */
  rest: string
}

/** Lower case, no accents, no Arabic diacritics/tatweel/hamza, one form for alef/teh marbuta/yeh. */
export function normalize(s: string): string {
  return s.toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي') // before NFD, which splits them
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u0640ء]/g, '')
    .replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim()
}

interface Stem { text: string; whole: boolean; weak: boolean }
const parse = (w: string): Stem => {
  const weak = w.startsWith('~')
  const body = weak ? w.slice(1) : w
  return { text: normalize(body), whole: body.startsWith('='), weak }
}
const parseAll = <K extends string>(o: Record<K, string[]>) =>
  (Object.entries(o) as [K, string[]][]).map(([id, words]) => ({ id, stems: words.map(parse) }))

const KIND_LIST = parseAll(Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.words])) as Record<KindId, string[]>)
const PAGE_LIST = parseAll(PAGE_WORDS)
const PROVINCE_LIST = parseAll(PROVINCE_WORDS)
const TRAIT_LIST = TRAITS.map((t) => ({ ...t, stems: t.words.map(parse) }))
const STOP = new Set(STOP_WORDS.map(normalize))
const AMBIGUOUS = new Set(AMBIGUOUS_CITIES.map(normalize))
const PREPOSITIONS = new Set(PLACE_PREPOSITIONS)
const COMMUNE = new Map(Object.entries(COMMUNE_WORDS).flatMap(([city, words]) => words.map((w) => [normalize(w), city] as const)))

/** Arabic words carry prefixes (و، ب، ل، ال، بال، لل…): the word, then the word without them. */
function variants(w: string): string[] {
  const out = [w]
  if (/^[\u0600-\u06FF]/.test(w)) {
    for (const p of ['وبال', 'عال', 'وال', 'بال', 'فال', 'ولل', 'لل', 'ال', 'وب', 'و', 'ب', 'ل', 'ف']) {
      if (w.startsWith(p) && w.length - p.length >= 3) out.push(w.slice(p.length))
    }
  }
  return out
}

/** How a text (word or phrase) matches a list: exactly, by its beginning, or not. Exact wins over beginnings. */
function match(v: string, stems: Stem[]): { exact: boolean; weak: boolean } | null {
  const exact = stems.find((s) => s.text === v)
  if (exact) return { exact: true, weak: exact.weak }
  const start = v.includes(' ') ? undefined : stems.find((s) => !s.whole && s.text.length >= 4 && !s.text.includes(' ') && v.startsWith(s.text))
  return start ? { exact: false, weak: start.weak } : null
}

interface Found { kinds: { id: KindId; weak: boolean }[]; pages: { id: BrunoPage; weak: boolean }[]; trait: number; province: string | null }

/** What one word or phrase means; null when it is in no list. */
function meaning(text: string, belgian: boolean): Found | null {
  for (const v of text.includes(' ') ? [text] : variants(text)) {
    const best = <T,>(list: { id: T; stems: Stem[] }[]) => {
      const hits = list.flatMap((x) => { const m = match(v, x.stems); return m ? [{ id: x.id, ...m }] : [] })
      return hits.some((h) => h.exact) ? hits.filter((h) => h.exact) : hits
    }
    const kinds = best(KIND_LIST)
    const pages = best(PAGE_LIST)
    const trait = TRAIT_LIST.findIndex((t) => match(v, t.stems))
    const province = belgian ? best(PROVINCE_LIST)[0]?.id ?? null : null
    if (kinds.length || pages.length || trait >= 0 || province) return { kinds, pages, trait, province }
  }
  return null
}

/** Written for Belgium only: not offered in another country. */
const BELGIAN_PAGES: BrunoPage[] = ['guide', 'numbers', 'ramadan', 'newcomer']
/** Offered in the Arabic interface only (see `hasSettlingPages`). */
const SETTLING_PAGES: BrunoPage[] = ['guide', 'newcomer']
/** «شغل بمطعم», «مطعم للبيع»: a job, a business for sale, not a restaurant. But "avocat droit du travail" is a lawyer. */
const takesOver = (p: BrunoPage, kinds: KindId[]) => p === 'shops' || (p === 'jobs' && !kinds.includes('lawyer'))

/** A town of the visitor's country at this position, only its own («nice» is a city in France only). */
function cityAt(text: string, before: string | undefined, country: CountryCode): City | null {
  for (const v of variants(text)) {
    const c = findCity(COMMUNE.get(v) ?? v)
    if (!c || countryOfRegion(c.province) !== country) continue
    if (AMBIGUOUS.has(v) && v === text && !(before && PREPOSITIONS.has(before))) continue
    return c
  }
  return null
}

const POSTCODE_REGION: [number, number, string][] = [
  [1000, 1299, 'brussels'], [1300, 1499, 'walloon-brabant'], [1500, 1999, 'flemish-brabant'], [2000, 2999, 'antwerp'], [3000, 3499, 'flemish-brabant'],
  [3500, 3999, 'limburg'], [4000, 4999, 'liege'], [5000, 5999, 'namur'], [6000, 6599, 'hainaut'], [6600, 6999, 'luxembourg'], [7000, 7999, 'hainaut'],
  [8000, 8999, 'west-flanders'], [9000, 9999, 'east-flanders'],
]

export function understand(text: string, country: CountryCode = 'BE', lang: Lang = 'ar'): BrunoQuery {
  const belgian = country === 'BE'
  const tokens = text.split(/[\s'’\-_/.,;:!?؟،؛()]+/).map((raw) => ({ raw: raw.replace(/[^\p{L}\p{M}\p{N}]/gu, ''), norm: normalize(raw) })).filter((x) => x.norm)
  const kinds: Found['kinds'] = []
  const pages: Found['pages'] = []
  const words: BrunoWord[] = []
  let province: string | null = null
  let city: string | null = null
  let traitCategory: string | null = null
  const setCity = (c: City) => {
    if (province) return
    province = c.province
    if (cityLabel(c.fr, 'fr') !== mainCity(c.province, 'fr')) city = c.fr
  }

  for (let i = 0; i < tokens.length;) {
    let used = 0
    // the longest phrase first («لم شمل», «سان جيل», "saint josse ten noode")
    for (let n = Math.min(4, tokens.length - i); n >= 1 && !used; n--) {
      const part = tokens.slice(i, i + n).map((x) => x.norm).join(' ')
      const c = cityAt(part, tokens[i - 1]?.norm, country)
      if (c) { setCity(c); used = n; break }
      const f = meaning(part, belgian)
      if (!f) continue
      used = n
      kinds.push(...f.kinds)
      pages.push(...f.pages)
      if (f.province) province ??= f.province
      if (f.trait >= 0) {
        words.push({ norm: part, raw: tokens.slice(i, i + n).map((x) => x.raw).join(' ') })
        traitCategory ??= TRAITS[f.trait].category ?? null
      }
    }
    if (!used) {
      const w = tokens[i]
      const code = belgian && /^[1-9]\d{3}$/.test(w.norm) ? Number(w.norm) : 0
      if (code) {
        province ??= POSTCODE_REGION.find(([a, b]) => code >= a && code <= b)?.[2] ?? null
        city ??= COMMUNE_POSTCODES[w.norm] ?? null
      } else if (!variants(w.norm).some((v) => STOP.has(v)) && w.norm.length > 1) words.push(w)
      used = 1
    }
    i += used
  }

  // A weak word counts only when nothing clearer was said.
  const clear = kinds.some((k) => !k.weak) || pages.some((p) => !p.weak) || traitCategory !== null
  // It also counts as a detail of the same category: «طبيب أطفال», not «ملابس أطفال».
  const sure = new Set(kinds.filter((x) => !x.weak).map((x) => KINDS[x.id].category))
  let k = clear ? kinds.filter((x) => !x.weak || sure.has(KINDS[x.id].category)) : kinds
  const pg = clear ? pages.filter((x) => !x.weak) : pages
  const over = pg.some((p) => takesOver(p.id, k.map((x) => x.id)))
  if (over) k = []
  let ids = [...new Set(k.map((x) => x.id))]
  if (!over && traitCategory && !ids.some((id) => KINDS[id].category === traitCategory)) {
    ids = [...ids, traitCategory as KindId] // food, sweets: the kind has the name of its category
  }
  // «دكتور أسنان»: the exact kind, not every doctor
  ids = ids.filter((id) => !KINDS[id].broad || !ids.some((o) => !KINDS[o].broad && KINDS[o].category === KINDS[id].category))

  const allowed = [...new Set(pg.map((p) => p.id))].filter((p) => (belgian || !BELGIAN_PAGES.includes(p)) && (lang === 'ar' || !SETTLING_PAGES.includes(p)))
  return {
    kinds: ids, category: ids[0] ? KINDS[ids[0]].category : null, province, city, pages: allowed,
    weakPages: allowed.length > 0 && !clear, words, rest: words.map((w) => w.norm).join(' '),
  }
}

export const kindCategories = (q: BrunoQuery): string[] => [...new Set(q.kinds.map((k) => KINDS[k].category))]

// ---------------------------------------------------------------------------
// Choosing the places
// ---------------------------------------------------------------------------

/** The fields of a listing that are looked at. */
export interface PlaceText {
  id: number; name: string; category: string; type_label: string | null; province: string
  city: string | null; address: string | null; description?: Record<string, string> | null
}

export function isKind(p: PlaceText, id: KindId): boolean {
  const k = KINDS[id]
  if (p.category !== k.category) return false
  const type = normalize(p.type_label ?? '')
  const both = `${type} ${normalize(p.name)}`
  if (k.not?.test(both)) return false
  if (k.type) return k.type.test(type)
  return k.is ? k.is.test(both) : true
}

/** Edit distance, given up above `max`. */
export function distance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = row
  }
  return prev[b.length]
}
const allowedTypos = (w: string) => (w.length >= 8 ? 2 : w.length >= 5 ? 1 : 0)

const AR_SOUNDS: Record<string, string> = {
  ب: 'b', ت: 't', ط: 't', ث: 't', ج: 'j', د: 'd', ض: 'd', ذ: 'z', ظ: 'z', ز: 'z', ر: 'r', س: 's', ص: 's', ش: 's', غ: 'g', ف: 'f', ق: 'k', ك: 'k', ل: 'l', م: 'm', ن: 'n',
}
/** The consonants of a name, the same for «بلدي» and "Baladi", so a name written in Arabic finds the sign in Latin letters. */
export function sound(word: string): string {
  const s = /[\u0600-\u06FF]/.test(word)
    ? [...word].map((c) => AR_SOUNDS[c] ?? '').join('')
    : word.replace(/kh/g, '').replace(/[sc]h/g, 's').replace(/dj/g, 'j').replace(/ph/g, 'f').replace(/[cq]/g, 'k').replace(/p/g, 'b').replace(/v/g, 'f').replace(/x/g, 'ks').replace(/[^bdfgjklmnrstz]/g, '')
  return s.replace(/(.)\1+/g, '$1')
}

/** Does the place mention this word (type, name, city, address, description)? 2 = as written, 1 = same sound or a typo, 0 = no. */
function mentions(p: PlaceText, w: BrunoWord): 0 | 1 | 2 {
  const trait = TRAIT_LIST.find((t) => variants(w.norm).some((v) => match(v, t.stems)))
  const name = normalize(p.name)
  const all = `${normalize(p.type_label ?? '')} ${name} ${normalize(p.city ?? '')} ${normalize(p.address ?? '')} ${normalize(Object.values(p.description ?? {}).join(' '))}`
  if (trait) return trait.is.test(all) ? 2 : 0
  const parts = all.split(' ')
  const forms = variants(w.norm)
  if (forms.some((v) => parts.some((x) => x === v || (v.length >= 3 && x.startsWith(v)) || (v.length >= 5 && x.includes(v))))) return 2
  const nameParts = name.split(' ')
  if (forms.some((v) => nameParts.some((x) => x.length >= 5 && distance(v, x) <= allowedTypos(v)))) return 1
  const arabic = /[\u0600-\u06FF]/.test(w.norm)
  return arabic && forms.some((v) => { const s = sound(v); return s.length >= 3 && nameParts.some((x) => !/[\u0600-\u06FF]/.test(x) && sound(x) === s) }) ? 1 : 0
}

function inCity(p: PlaceText, city: string): boolean {
  if (findCity(p.city)?.fr === city) return true
  const code = /\b[1-9]\d{3}\b/.exec(p.address ?? '')?.[0]
  return (code !== undefined && COMMUNE_POSTCODES[code] === city) || (p.address ?? '').split(/[\d,]+/).some((x) => x.trim() !== '' && findCity(x)?.fr === city)
}

export interface Picked<T> {
  places: T[]
  /** where they are: as asked, or wider because there was nothing there */
  where: 'asked' | 'wider'
  /** words no place mentions («شاورما»): the places are of the right kind, but say so */
  missing: BrunoWord[]
}

/** The places that answer the question, in the given order (paid places first, labelled in the app). */
export function pickPlaces<T extends PlaceText>(q: BrunoQuery, all: T[]): Picked<T> {
  const none: Picked<T> = { places: [], where: 'asked', missing: [] }
  let list = q.kinds.length ? all.filter((p) => q.kinds.some((k) => isKind(p, k))) : q.words.length ? all : []
  if (!list.length) return none
  let missing: BrunoWord[] = []
  if (q.words.length) {
    const scored = list.map((p) => ({ p, hits: q.words.map((w) => mentions(p, w)) }))
    const count = (h: number[]) => h.filter(Boolean).length
    const best = Math.max(...scored.map((s) => count(s.hits)))
    // without a kind it is a name: every word must be there
    if (!q.kinds.length && best < q.words.length) return none
    if (best > 0) {
      const top = scored.filter((s) => count(s.hits) === best)
      const sure = Math.max(...top.map((s) => s.hits.reduce<number>((a, b) => a + b, 0)))
      const kept = top.filter((s) => s.hits.reduce<number>((a, b) => a + b, 0) === sure)
      list = kept.map((s) => s.p)
      missing = q.words.filter((_, i) => !kept.some((s) => s.hits[i]))
    } else missing = q.words
  }
  let where: Picked<T>['where'] = 'asked'
  if (q.province) {
    const region = list.filter((p) => p.province === q.province)
    const near = q.city ? region.filter((p) => inCity(p, q.city!)) : region
    where = near.length ? 'asked' : 'wider'
    list = near.length ? near : region.length ? region : list
  }
  // «محاسب أو محامي»: one of each in turn, so the few are not lost behind the many
  if (q.kinds.length > 1) {
    const groups = q.kinds.map((k) => list.filter((p) => isKind(p, k)))
    const mixed = new Set<T>()
    for (let i = 0; i < list.length; i++) for (const g of groups) if (g[i]) mixed.add(g[i])
    list = [...mixed]
  }
  return { places: list, where, missing }
}

const VOCABULARY = [...new Set([...KIND_LIST, ...PAGE_LIST, ...PROVINCE_LIST, ...TRAIT_LIST].flatMap((x) => x.stems.filter((s) => !s.weak && !s.whole && !s.text.includes(' ') && s.text.length >= 4).map((s) => s.text)))]

/** «مسجذ», "restorant": the question with unknown words replaced by the closest known one; null when there is none.
 *  Only for a question that found nothing, so a shop name is never "corrected". */
export function fixTypos(text: string, q: BrunoQuery): string | null {
  let changed = false
  const fixed = text.split(/\s+/).map((raw) => {
    const n = normalize(raw)
    if (!q.words.some((w) => w.norm === n)) return raw
    let best: string | null = null
    let least = 3
    for (const v of variants(n)) {
      const max = v.length >= 8 ? 2 : v.length >= 4 ? 1 : 0
      for (const s of VOCABULARY) { const d = distance(v, s, max); if (d <= max && d < least) { least = d; best = s } }
    }
    if (!best) return raw
    changed = true
    return best
  }).join(' ')
  return changed ? fixed : null
}
