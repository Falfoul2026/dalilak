// Bruno, Yousef's bear, is the face of Shuhon (migration 0024): his pictures, his channel links and
// «برونو بيرشّح», his pick of the week. Everything here is loaded in the browser only, and a missing table
// (SQL not run yet) simply means "no links / no pick", never a broken page.
import { withI18n, type I18nText } from './i18nText'
import { supabase } from './supabase'
import { getListingsByIds } from './listings'
import { fetchRunningOffers, todayBrussels, type Offer } from './offers'
import type { Listing } from './types'

const base = () => import.meta.env.BASE_URL.replace(/\/?$/, '/')
/** Bruno's pictures in /public/bruno (cut out, transparent background). */
export const brunoImg = (kind: 'full' | 'face' | 'sign' | 'logo' = 'face') => `${base()}bruno/${kind === 'full' ? 'bruno' : `bruno-${kind}`}.webp`
/** Houses at night, behind Bruno on the opening screen. */
export const cityImg = () => `${base()}bruno/city.webp`

export interface BrunoSettings {
  youtube_url: string | null
  tiktok_url: string | null
  instagram_url: string | null
  facebook_url: string | null
  video_url: string | null
}
export const BRUNO_LINK_KEYS = ['youtube_url', 'tiktok_url', 'instagram_url', 'facebook_url', 'video_url'] as const
/** Bruno in Brussels accounts (from Yousef): used until the SQL is run or when the settings cannot be loaded.
 *  Once the table exists, what Yousef saves in /admin/bruno wins (an emptied link is hidden). */
export const DEFAULT_BRUNO: BrunoSettings = {
  youtube_url: 'https://www.youtube.com/@brunoinbrussels',
  tiktok_url: 'https://www.tiktok.com/@brunoinbrussels',
  instagram_url: 'https://www.instagram.com/brunoinbrussels',
  facebook_url: 'https://www.facebook.com/brunoinbrusselsbe',
  video_url: null,
}

const missingTable = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|Could not find the table/i.test(e.message ?? '')))

const httpsOnly = (v: unknown) => (typeof v === 'string' && /^https:\/\//.test(v) ? v : null)

export async function fetchBrunoSettings(): Promise<BrunoSettings> {
  if (!supabase) return DEFAULT_BRUNO
  try {
    const { data, error } = await supabase.from('bruno_settings').select(BRUNO_LINK_KEYS.join(',')).eq('id', 1).maybeSingle()
    if (error || !data) return DEFAULT_BRUNO
    const row = data as unknown as Record<string, unknown>
    return Object.fromEntries(BRUNO_LINK_KEYS.map((k) => [k, httpsOnly(row[k])])) as unknown as BrunoSettings
  } catch {
    return DEFAULT_BRUNO
  }
}

/** The YouTube video id of a watch/short/youtu.be link (for the thumbnail), or null. */
export function youtubeId(url: string | null): string | null {
  if (!url) return null
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}

export interface BrunoPickRow {
  id: number
  listing_id: number
  offer_id: number | null
  note: string | null
  starts_on: string
  ends_on: string
  is_paid: boolean
  /** 0029: the texts in the other languages */
  i18n?: I18nText
}
export interface BrunoPick extends BrunoPickRow { listing: Listing; offer: Offer | null }

export const PICK_COLUMNS = 'id,listing_id,offer_id,note,starts_on,ends_on,is_paid'

/** This week's pick (RLS shows only picks running today whose shop is active), with its shop and offer. */
export async function fetchBrunoPick(): Promise<BrunoPick | null> {
  if (!supabase) return null
  const today = todayBrussels()
  const sb = supabase
  const { data, error } = await withI18n(PICK_COLUMNS, (cols) => sb.from('bruno_picks').select(cols)
    .lte('starts_on', today).gte('ends_on', today).order('starts_on', { ascending: false }).order('id', { ascending: false }).limit(1))
  if (missingTable(error)) return null
  if (error) throw error
  const row = (data as unknown as BrunoPickRow[])[0]
  if (!row) return null
  const [listing] = await getListingsByIds([row.listing_id])
  if (!listing) return null
  const offer = row.offer_id ? (await fetchRunningOffers(row.listing_id)).find((o) => o.id === row.offer_id) ?? null : null
  return { ...row, listing, offer }
}

// ---- admin (/admin/bruno) ----

export async function adminSaveBrunoSettings(v: Record<string, string>): Promise<void> {
  const { error } = await supabase!.rpc('admin_save_bruno_settings', { p: v })
  if (error) throw error
}

/** All picks (the admin reads every row), newest first. */
export async function adminBrunoPicks(): Promise<BrunoPickRow[]> {
  const { data, error } = await withI18n(PICK_COLUMNS, (cols) => supabase!.from('bruno_picks').select(cols).order('starts_on', { ascending: false }).limit(100))
  if (missingTable(error)) return []
  if (error) throw error
  return data as unknown as BrunoPickRow[]
}

export interface BrunoPickInput { listing_id: string; offer_id: string; note: string; starts_on: string; ends_on: string; is_paid: boolean }

export async function adminSaveBrunoPick(id: number | null, v: BrunoPickInput): Promise<number> {
  const { data, error } = await supabase!.rpc('admin_save_bruno_pick', { p_id: id, p: v })
  if (error) throw error
  return data as number
}

export async function adminDeleteBrunoPick(id: number): Promise<void> {
  const { error } = await supabase!.rpc('admin_delete_bruno_pick', { p_id: id })
  if (error) throw error
}

/** Monday of this week and the Sunday after it (Brussels), the default dates of a new pick. */
export function thisWeek(today = todayBrussels()): { from: string; to: string } {
  const d = new Date(`${today}T12:00:00Z`)
  const back = (d.getUTCDay() + 6) % 7
  const mon = new Date(d.getTime() - back * 86400000)
  const sun = new Date(mon.getTime() + 6 * 86400000)
  return { from: mon.toISOString().slice(0, 10), to: sun.toISOString().slice(0, 10) }
}
