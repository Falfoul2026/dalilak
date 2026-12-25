// Buy & Sell ("بيع وشراء"): public reads. Ads are written only from the admin panel.
import type { Lang } from '../i18n/langs'
import { locale } from './format'
import type { SellerType } from './adDetails'
import type { I18nText } from './i18nText'
import { supabase } from './supabase'

export type AdCategory = 'business' | 'real_estate' | 'cars' | 'furniture' | 'other' | 'room' | 'flat'
export type AdStatus = 'active' | 'sold' | 'hidden'

export interface Ad {
  id: number
  slug: string
  title: string
  category: AdCategory
  city: string
  price_eur: number | null
  description: string
  status: AdStatus
  cover_path: string | null
  sold_at: string | null
  created_at: string
  /** Paid "Featured" boost (0022): shown first and labelled «مميّز» until this day. */
  featured_until?: string | null
  /** 0026: who sells (only the kind is public, never the name) and the structured details (src/lib/adDetails.ts). */
  seller_type?: SellerType | null
  details?: Record<string, string>
  /** 0029: the texts in the other languages; details are `d_<key>` */
  i18n?: I18nText
}

export interface AdPhoto {
  id: number
  storage_path: string
  sort_order: number
}

/** Buy & Sell sections. */
export const MARKET_CATEGORIES: { slug: AdCategory; icon: string }[] = [
  { slug: 'business', icon: '🏪' },
  { slug: 'real_estate', icon: '🏠' },
  { slug: 'cars', icon: '🚗' },
  { slug: 'furniture', icon: '🛋️' },
  { slug: 'other', icon: '📦' },
]
/** Housing («سكن», migration 0020): rentals, price per month. */
export const HOUSING_CATEGORIES: { slug: AdCategory; icon: string }[] = [
  { slug: 'room', icon: '🛏️' },
  { slug: 'flat', icon: '🏢' },
]
/** «محلات للتسليم»: the business ads of Buy & Sell on their own page (they stay in Buy & Sell too). */
export const SHOP_SALE_CATEGORIES = MARKET_CATEGORIES.filter((c) => c.slug === 'business')
export const AD_CATEGORIES = [...MARKET_CATEGORIES, ...HOUSING_CATEGORIES]
export const isRental = (c: AdCategory) => c === 'room' || c === 'flat'

export const AD_COLUMNS_0007 = 'id,slug,title,category,city,price_eur,description,status,cover_path,sold_at,created_at'
export const AD_COLUMNS_0022 = AD_COLUMNS_0007 + ',featured_until'
export const AD_COLUMNS_0026 = AD_COLUMNS_0022 + ',seller_type,details'
export const AD_COLUMNS = AD_COLUMNS_0026 + ',i18n'
const missingColumn = (e: { code?: string } | null) => Boolean(e && (e.code === '42703' || e.code === 'PGRST204'))

/** Runs a query with the newest columns, and again with fewer if the SQL (0029, 0026, 0022) has not been run yet. */
export async function withAdColumns<T>(run: (cols: string) => PromiseLike<{ data: T; error: { code?: string; message?: string } | null }>) {
  let r = await run(AD_COLUMNS)
  if (missingColumn(r.error)) r = await run(AD_COLUMNS_0026)
  if (missingColumn(r.error)) r = await run(AD_COLUMNS_0022)
  return missingColumn(r.error) ? run(AD_COLUMNS_0007) : r
}

const todayBe = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(new Date())
export const isFeaturedAd = (a: Pick<Ad, 'featured_until' | 'status'>) =>
  a.status === 'active' && !!a.featured_until && a.featured_until >= todayBe()

/** The table may not exist yet (migration 0007 not run): treat that as "no ads" instead of breaking pages. */
const missingTable = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|Could not find the table/i.test(e.message ?? '')))

/** Visible ads: active first (newest first), then sold. */
export async function fetchAds(): Promise<Ad[]> {
  if (!supabase) return []
  const sb = supabase
  const { data, error } = await withAdColumns((cols) => sb.from('ads').select(cols).order('created_at', { ascending: false }).limit(500))
  if (missingTable(error)) return []
  if (error) throw error
  const ads = data as unknown as Ad[]
  return [...ads.filter(isFeaturedAd), ...ads.filter((a) => a.status === 'active' && !isFeaturedAd(a)), ...ads.filter((a) => a.status !== 'active')]
}

export async function getAdBySlug(slug: string): Promise<Ad | null> {
  if (!supabase) return null
  const sb = supabase
  const { data, error } = await withAdColumns((cols) => sb.from('ads').select(cols).eq('slug', slug).maybeSingle())
  if (missingTable(error)) return null
  if (error) throw error
  return data as unknown as Ad | null
}

export async function adPhotos(adId: number): Promise<AdPhoto[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('ad_photos').select('id,storage_path,sort_order').eq('ad_id', adId).order('sort_order').order('id')
  if (missingTable(error)) return []
  if (error) throw error
  return data as AdPhoto[]
}

export function adPhotoUrl(path: string): string {
  const base = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''
  return `${base}/storage/v1/object/public/ad-photos/${path.split('/').map(encodeURIComponent).join('/')}`
}

/** "8 500 €" style, without cents when the price is whole. null when no price. */
export function formatPrice(price: number | null, lang: Lang): string | null {
  if (price === null || price === undefined) return null
  const n = Number(price)
  return new Intl.NumberFormat(locale(lang), {
    style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n)
}
