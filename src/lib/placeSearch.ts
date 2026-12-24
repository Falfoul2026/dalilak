// The search box on Home understands kinds of places like «اسأل برونو» does. The text search of the database compares
// letters, so «محاسب» also found «محامي»; it stays in use for names and for words Bruno does not know.
import type { CountryCode } from '../data/countries'
import type { Lang } from '../i18n/langs'
import { kindCategories, normalize, pickPlaces, understand, type BrunoQuery, type Picked } from './askBruno'
import { allPlaces } from './listings'
import type { Filters, Listing } from './types'

export interface KindSearch { q: BrunoQuery; found: Picked<Listing> }

/** The categories to look in when the text names a kind of place that fits the chosen category; null = use the text search. */
export function kindsInSearch(f: Filters, country: CountryCode, lang: Lang): { q: BrunoQuery; categories: string[] } | null {
  if (!f.q.trim()) return null
  const q = understand(f.q, country, lang)
  const categories = kindCategories(q).filter((c) => !f.category || c === f.category)
  return categories.length ? { q, categories } : null
}

/** The chosen region is a filter, so it is never widened; a place written in the text may be (and the page says so). */
export function chooseByKind(q: BrunoQuery, f: Filters, places: Listing[]): KindSearch | null {
  const text = normalize(f.q)
  // the full name of a shop («Restaurant O'Syrie»): the text search finds exactly that one
  if (text.includes(' ') && places.some((p) => normalize(p.name) === text)) return null
  const asked = f.province ? { ...q, province: null, city: q.province === f.province ? q.city : null } : q
  if (asked.city) asked.province = q.province
  return { q: asked, found: pickPlaces(asked, f.province ? places.filter((p) => p.province === f.province) : places) }
}

export async function searchByKind(f: Filters, country: CountryCode, lang: Lang): Promise<KindSearch | null> {
  const s = kindsInSearch(f, country, lang)
  if (!s) return null
  const lists = await Promise.all(s.categories.map((c) => allPlaces(c, country, f.sort ?? 'best')))
  return chooseByKind(s.q, f, lists.flat())
}
