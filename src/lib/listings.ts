// All reads of listing data go through here.
import { supabase } from './supabase'
import type { Filters, Listing, Photo, Review, SortKey } from './types'
import { currentCountry } from './country'

/** Columns sent to the browser (no search_doc, no timestamps). Safe on every database version. */
export const LISTING_COLUMNS =
  'id,slug,name,category,type_label,province,city,address,phone,website,rating_google,reviews_google,lat,lng,languages,' +
  'language_verified,status,is_premium,premium_until,is_verified,logo_path,description,offer_text,owner_id,source,' +
  'app_rating_avg,app_reviews_count,premium_active'
/** Opening hours, temporarily closed, bookings (migration 0021). */
const COLUMNS_0021 = ',hours,temp_closed,booking_mode'
/** Arabic checked (date) and last update of the details (migration 0026). */
export const COLUMNS_0026 = ',arabic_verified_on,info_updated_on'

const missingColumn = (e: { code?: string } | null) => Boolean(e && (e.code === '42703' || e.code === 'PGRST204'))
const missingFunction = (e: { code?: string } | null) => Boolean(e && e.code === 'PGRST202')

// Until Yousef runs the new SQL, the site keeps working with what the database has.
let has0026 = true
let has0021 = true
let hasCountry = true
let hasSort = true

/** Runs a listings query with the newest columns, or the older ones on a database without migrations 0026/0021. */
export async function withColumns<R extends { error: { code?: string } | null }>(run: (cols: string) => PromiseLike<R>): Promise<R> {
  if (has0026) {
    const r = await run(LISTING_COLUMNS + COLUMNS_0021 + COLUMNS_0026)
    if (!missingColumn(r.error)) return r
    has0026 = false
  }
  if (has0021) {
    const r = await run(LISTING_COLUMNS + COLUMNS_0021)
    if (!missingColumn(r.error)) return r
    has0021 = false
  }
  return run(LISTING_COLUMNS)
}

/** Calls a list function with the visitor's country (migration 0019), or without it on an older database. */
async function rpcList(name: string, args: Record<string, unknown>, country: string | null): Promise<Listing[]> {
  const call = (withCountry: boolean) => withColumns((cols) =>
    db().rpc(name, withCountry && country ? { ...args, p_country: country } : args).select(cols))
  let r = await call(hasCountry)
  if (hasCountry && country && !('p_sort' in args) && missingFunction(r.error)) { hasCountry = false; r = await call(false) }
  if (r.error) throw r.error
  return r.data as unknown as Listing[]
}

export const PAGE_SIZE = 30

function db() {
  if (!supabase) throw new Error('supabase_not_configured')
  return supabase
}

/** Home list / search: subscribed (premium) listings first – the UI labels them "مميّز" – then Google rating.
 *  Not used by "الأعلى تقييماً", which ranks by real ratings only (top_rated). */
export async function searchListings(f: Filters, offset = 0, limit = PAGE_SIZE, country: string | null = currentCountry()): Promise<Listing[]> {
  const sort = f.sort ?? 'best'
  const args = {
    q: f.q.trim() || null,
    p_category: f.category,
    p_province: f.province,
    p_boost: sort === 'best', // any other order is free of payment
    p_limit: limit,
    p_offset: offset,
  }
  if (sort !== 'best' && hasSort) {
    try {
      return await rpcList('search_listings', { ...args, p_sort: sort }, country)
    } catch (e) {
      if (!missingFunction(e as { code?: string })) throw e
      hasSort = false
    }
  }
  return rpcList('search_listings', args, country)
}

const PLACES_BATCH = 100 // the most one call returns
const PLACES_MAX = 1000
const PLACES_TTL = 5 * 60_000
const placesCache = new Map<string, { at: number; list: Promise<Listing[]> }>()

/** Every place of a category (or of the whole directory) in the visitor's country, best first (or as sorted). Kept for 5 minutes:
 *  «اسأل برونو» chooses from it by what each place really is, which the text search cannot tell. */
export function allPlaces(category: string | null, country: string | null = currentCountry(), sort: SortKey = 'best'): Promise<Listing[]> {
  const key = `${country}/${category}/${sort}`
  const hit = placesCache.get(key)
  if (hit && Date.now() - hit.at < PLACES_TTL) return hit.list
  const list = (async () => {
    const out = new Map<number, Listing>()
    for (let offset = 0; offset < PLACES_MAX; offset += PLACES_BATCH) {
      const page = await searchListings({ q: '', category, province: null, sort }, offset, PLACES_BATCH, country)
      for (const l of page) out.set(l.id, l)
      if (page.length < PLACES_BATCH) break
    }
    return [...out.values()]
  })()
  placesCache.set(key, { at: Date.now(), list })
  list.catch(() => placesCache.delete(key)) // try again next time
  return list
}

/** How many places match (migration 0026); null when the database cannot tell yet. */
export async function countListings(f: Filters, country: string | null = currentCountry()): Promise<number | null> {
  const { data, error } = await db().rpc('count_listings', { q: f.q.trim() || null, p_category: f.category, p_province: f.province, p_country: country })
  return error ? null : (data as number)
}

export async function topRated(category: string | null, province: string | null, limit = 50, country: string | null = currentCountry()): Promise<Listing[]> {
  return rpcList('top_rated', { p_category: category, p_province: province, p_limit: limit }, country)
}

/** Premium only, shuffled by `seed` so every premium business gets equal exposure. */
export async function featuredListings(seed: string, category: string | null = null, province: string | null = null, limit = 20,
  country: string | null = currentCountry()): Promise<Listing[]> {
  return rpcList('featured_listings', { p_category: category, p_province: province, p_seed: seed, p_limit: limit }, country)
}

export async function getListingBySlug(slug: string): Promise<Listing | null> {
  const { data, error } = await withColumns((cols) => db().from('listings').select(cols).eq('slug', slug).maybeSingle())
  if (error) throw error
  return data as unknown as Listing | null
}

export async function getListingsByIds(ids: number[]): Promise<Listing[]> {
  if (ids.length === 0) return []
  const { data, error } = await withColumns((cols) => db().from('listings').select(cols).in('id', ids))
  if (error) throw error
  return data as unknown as Listing[]
}

export async function listingReviews(listingId: number): Promise<Review[]> {
  const { data, error } = await db().rpc('listing_reviews', { p_listing_id: listingId })
  if (error) throw error
  return data as Review[]
}

/** Approved photos; RLS returns them only while premium is active. */
export async function listingPhotos(listingId: number): Promise<Photo[]> {
  const { data, error } = await db()
    .from('listing_photos')
    .select('id,kind,storage_path,sort_order')
    .eq('listing_id', listingId)
    .eq('status', 'approved')
    .order('sort_order')
  if (error) throw error
  return data as Photo[]
}

export function photoUrl(path: string): string {
  const base = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''
  return `${base}/storage/v1/object/public/listing-photos/${path.split('/').map(encodeURIComponent).join('/')}`
}

export type EventKind = 'view' | 'call' | 'directions' | 'website' | 'share'

/** Anonymous counter (counts only, nothing about the visitor); never blocks or breaks the page.
 *  A page view is counted once per listing per browser tab session, so reloads do not inflate the stats. */
export function track(listingId: number, kind: EventKind) {
  if (!supabase) return
  if (kind === 'view') {
    try {
      const key = `dalilak.viewed.${listingId}`
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch { /* storage blocked: count anyway */ }
  }
  try {
    supabase.rpc('track_event', { p_listing_id: listingId, p_kind: kind }).then(() => undefined, () => undefined)
  } catch { /* never let statistics break the page */ }
}

export function logSearch(f: Filters, results: number) {
  if (!f.q.trim()) return
  supabase
    ?.rpc('log_search', { q: f.q.trim(), p_category: f.category, p_province: f.province, p_results: results })
    .then(() => undefined, () => undefined)
}
