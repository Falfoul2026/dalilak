// Build-time data for pre-rendering. Each query runs once per build and is
// shared by all ~1000 pages (4 languages), so Supabase is not hammered.
import { COLUMNS_0026, LISTING_COLUMNS, topRated } from './listings'
import { supabase } from './supabase'
import type { Listing } from './types'

const memo = new Map<string, Promise<unknown>>()
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (!memo.has(key)) memo.set(key, fn())
  return memo.get(key) as Promise<T>
}

/** Same formula as rating_score() in SQL (rating pulled to the average until there are enough reviews), so the
 *  pre-rendered list has the same order as the live one. */
function sortByScore(rows: Listing[]): Listing[] {
  const votes = rows.reduce((n, l) => n + l.reviews_google, 0)
  const mean = votes ? rows.reduce((n, l) => n + (l.rating_google ?? 0) * l.reviews_google, 0) / votes : 4
  const score = (l: Listing) => l.reviews_google > 0
    ? Math.round((((l.rating_google ?? 0) * l.reviews_google + mean * 20) / (l.reviews_google + 20)) * 1000) / 1000 : -1
  return [...rows].sort((a, b) => score(b) - score(a) || b.reviews_google - a.reviews_google || a.id - b.id)
}

/** All active listings, ordered like the home list. */
export function allActiveListings(): Promise<Listing[]> {
  return once('all', async () => {
    if (!supabase) return []
    const sb = supabase
    const rows: Listing[] = []
    // Hours are left out on purpose: «open now» at build time would be wrong when the page is read.
    let cols = LISTING_COLUMNS + COLUMNS_0026
    if ((await sb.from('listings').select(cols).limit(1)).error) cols = LISTING_COLUMNS // before migration 0026
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb
        .from('listings')
        .select(cols)
        .eq('status', 'active')
        .order('rating_google', { ascending: false, nullsFirst: false })
        .order('reviews_google', { ascending: false })
        .order('id')
        .range(from, from + 999)
      if (error) throw new Error(`[build] listings query failed: ${error.message}`)
      rows.push(...(data as unknown as Listing[]))
      if (!data || data.length < 1000) break
    }
    return sortByScore(rows)
  })
}

export const topRatedAll = () => once('top', () => (supabase ? topRated(null, null, 50) : Promise.resolve([])))

/** Visible ads for pre-rendering. Never fails the build (e.g. before migration 0007 is run). */
export const allVisibleAds = () => once('ads', async () => {
  try {
    const { fetchAds } = await import('./market')
    return await fetchAds()
  } catch (e) {
    console.warn('[build] ads skipped:', (e as Error).message)
    return []
  }
})
