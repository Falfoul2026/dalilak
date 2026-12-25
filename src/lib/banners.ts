// Paid banner ads ("إعلاناتكم"). The database only returns banners that are running today.
import { withI18n, type I18nText } from './i18nText'
import { supabase } from './supabase'

export interface Banner {
  id: number
  title: string
  image_path: string | null
  link_url: string | null
  starts_on: string | null
  ends_on: string | null
  is_visible: boolean
  sort_order: number
  /** 0029: the texts in the other languages */
  i18n?: I18nText
}

export const BANNER_COLUMNS = 'id,title,image_path,link_url,starts_on,ends_on,is_visible,sort_order'

const missingTable = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|Could not find the table/i.test(e.message ?? '')))

/** Order of the ad places (decision by Yousef, 21 Dec 2026): the newest ad is place 1, older ones move down.
 *  Higher `sort_order` first (a new banner gets the highest; the admin can move one up or down), then newest id. */
export function sortBanners<T extends Pick<Banner, 'id' | 'sort_order'>>(items: T[]): T[] {
  return [...items].sort((a, b) => b.sort_order - a.sort_order || b.id - a.id)
}

/** Running banners, newest first (see `sortBanners`). */
export async function fetchRunningBanners(): Promise<Banner[]> {
  if (!supabase) return []
  const sb = supabase
  const { data, error } = await withI18n(BANNER_COLUMNS, (cols) => sb.from('banners').select(cols).limit(20))
  if (missingTable(error) || error) return []
  return sortBanners((data as unknown as Banner[]).filter((b) => b.image_path))
}

/** Home ad places: 5 near the top (decision by Yousef 21 Dec 2026), then 3 inside the list of shops (after shops 6, 12 and 18). */
export const TOP_AD_SLOTS = 5
export const LIST_AD_SLOTS = 3
export const LIST_AD_EVERY = 6
export const HOME_AD_SLOTS = TOP_AD_SLOTS + LIST_AD_SLOTS

/** Spread the ordered banners over `slots` places: banner i goes to place i % slots, so banner 1 is in place 1,
 *  banner 2 in place 2 …; with more banners than places they share a place and slide. */
export function bannerSlots(items: Banner[], slots: number): Banner[][] {
  const out: Banner[][] = Array.from({ length: slots }, () => [])
  items.forEach((b, i) => out[i % slots].push(b))
  return out
}

/** The Home place (1-based) of the i-th running banner, for the admin list. */
export function bannerPlace(index: number, slots = HOME_AD_SLOTS): number {
  return (index % slots) + 1
}

export function bannerImageUrl(path: string): string {
  const base = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''
  return `${base}/storage/v1/object/public/banners/${path.split('/').map(encodeURIComponent).join('/')}`
}

/** A banner can open a shop page of Shuhon (chosen in the admin): stored as the shop's public https address,
 *  opened inside the app/site by the router. */
const OWN_SITES = ['https://falfoul2026.github.io/dalilak', 'https://shuhon.com']
const siteUrls = (): string[] => {
  const env = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').replace(/\/$/, '')
  return [...new Set([env, ...OWN_SITES].filter((u) => /^https:\/\//i.test(u)))]
}

export function shopLink(slug: string): string {
  return `${siteUrls()[0]}/l/${encodeURIComponent(slug)}/`
}

export function shopSlugFromLink(url: string | null): string | null {
  if (!url) return null
  for (const site of siteUrls()) {
    const m = url.startsWith(`${site}/l/`) ? url.slice(site.length + 3).match(/^([^/?#]+)\/?$/) : null
    if (m) return decodeURIComponent(m[1])
  }
  return null
}

/** wa.me link <-> number + message, for the admin form. */
export function buildWhatsappUrl(number: string, message: string): string {
  const digits = number.replace(/[^\d]/g, '').replace(/^00/, '')
  return `https://wa.me/${digits}${message.trim() ? `?text=${encodeURIComponent(message.trim())}` : ''}`
}

export function parseWhatsappUrl(url: string | null): { number: string; message: string } | null {
  if (!url) return null
  try {
    const u = new URL(url)
    if (u.hostname !== 'wa.me') return null
    return { number: u.pathname.replace(/\//g, ''), message: u.searchParams.get('text') ?? '' }
  } catch {
    return null
  }
}
