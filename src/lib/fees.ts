// Fees for Buy & Sell / housing ads and for bookings (migrations 0022/0023). Yousef can change the amounts in
// /admin/ads; the defaults below are used until the SQL is run or when the settings cannot be loaded.
import { supabase } from './supabase'

export interface MarketSettings {
  free_below: number; low_fee: number; mid_from: number; mid_fee: number; high_from: number; high_fee: number
  featured_fee: number; featured_days: number; ad_video_fee: number; ad_week1_fee: number; ad_week2_fee: number; ad_week4_fee: number; ad_bundle_fee: number
  sub_month_fee: number; sub_3month_fee: number; terms_version: string; booking_fee_per_person: number; bruno_pick_fee: number
}

export const DEFAULT_SETTINGS: MarketSettings = {
  free_below: 500, low_fee: 10, mid_from: 1000, mid_fee: 35, high_from: 100000, high_fee: 100, featured_fee: 15, featured_days: 14, ad_video_fee: 150, ad_week1_fee: 20, ad_week2_fee: 35, ad_week4_fee: 60, ad_bundle_fee: 190,
  sub_month_fee: 30, sub_3month_fee: 75,
  terms_version: '2026-12-20', booking_fee_per_person: 1, bruno_pick_fee: 40,
}

export async function fetchMarketSettings(): Promise<MarketSettings> {
  if (!supabase) return DEFAULT_SETTINGS
  try {
    const { data, error } = await supabase.from('market_settings').select('*').eq('id', 1).maybeSingle()
    if (error || !data) return DEFAULT_SETTINGS
    const out = { ...DEFAULT_SETTINGS }
    for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof MarketSettings)[]) {
      const v = (data as Record<string, unknown>)[k]
      if (v !== null && v !== undefined) (out as Record<string, unknown>)[k] = typeof DEFAULT_SETTINGS[k] === 'number' ? Number(v) : String(v)
    }
    return out
  } catch {
    return DEFAULT_SETTINGS
  }
}

/** "5 000", "5.000,50", "5000" -> 5000 (null when not a number). */
export function parsePrice(raw: string): number | null {
  let s = raw.replace(/[\s€]/g, '')
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '')
  s = s.replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  return Number(s)
}

/** The one-time fee for an ad with this asking price. */
export function feeFor(price: number | null, s: MarketSettings): number {
  if (price === null || price < s.free_below) return 0
  return price >= s.high_from ? s.high_fee : price >= s.mid_from ? s.mid_fee : s.low_fee
}

/** Complete package for a business for sale: the ad, the Featured boost and the video with Bruno, at their normal prices.
 *  Without a price yet: the fee of the usual 1,000–99,999 € range. */
export const shopPackageFee = (price: number | null, s: MarketSettings) =>
  (price === null ? s.mid_fee : feeFor(price, s)) + s.featured_fee + s.ad_video_fee

export const euro = (n: number, lang: string) =>
  new Intl.NumberFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)
