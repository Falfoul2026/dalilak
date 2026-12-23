// Offers & discounts («عروض وخصومات»). The database only returns offers that are running today
// (active, shop active, today in Brussels between the start and end dates).
import type { I18nText } from './i18nText'
import { supabase } from './supabase'

export interface OfferShop {
  id: number
  slug: string
  name: string
  category: string
  province: string
  city: string | null
  logo_path: string | null
  status: 'active' | 'pending' | 'hidden'
  /** paid/featured shop: its offers carry the "إعلان" label */
  premium_active: boolean
}

export interface Offer {
  id: number
  listing_id: number
  title: string
  discount_percent: number
  description: string | null
  starts_on: string
  ends_on: string
  is_active: boolean
  /** iftar offer (migration 0017): also listed on the Ramadan page */
  is_ramadan?: boolean
  /** migration 0021: the customer shows a coupon code / QR in the shop */
  has_coupon?: boolean
  /** 0029: the texts in the other languages */
  i18n?: I18nText
  listing: OfferShop | null
}

const OFFER_BASE = 'id,listing_id,title,discount_percent,description,starts_on,ends_on,is_active,'
export const OFFER_COLUMNS =
  OFFER_BASE + 'is_ramadan,has_coupon,i18n,' +
  'listing:listings(id,slug,name,category,province,city,logo_path,status,premium_active)'

/** Older databases: without translations (migration 0029 not run), without has_coupon (migration 0021 not run), without is_ramadan (0017 not run). */
export const OFFER_COLUMNS_0021 = OFFER_COLUMNS.replace('i18n,', '')
export const OFFER_COLUMNS_0017 = OFFER_COLUMNS_0021.replace('has_coupon,', '')
export const OFFER_COLUMNS_0013 = OFFER_COLUMNS_0017.replace('is_ramadan,', '')
export const OFFER_COLUMN_SETS = [OFFER_COLUMNS, OFFER_COLUMNS_0021, OFFER_COLUMNS_0017, OFFER_COLUMNS_0013]
export const missingColumn = (e: { code?: string } | null) => Boolean(e && (e.code === '42703' || e.code === 'PGRST204'))

const missingTable = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|Could not find the table/i.test(e.message ?? '')))

/** Today in Brussels, YYYY-MM-DD (same day boundary as the database). */
export const todayBrussels = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(new Date())

/** Whole days from `today` to the end date: 0 = last day today. */
export function daysLeft(endsOn: string, today = todayBrussels()): number {
  return Math.round((Date.parse(`${endsOn}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000)
}

/** Started in the last 3 days (today, yesterday or the day before): shows «جديد». */
export const isNewOffer = (o: Pick<Offer, 'starts_on'>, today = todayBrussels()) => {
  const since = -daysLeft(o.starts_on, today)
  return since >= 0 && since <= 2
}

export type OfferState = 'running' | 'scheduled' | 'expired' | 'off'
export const OFFER_STATE_KEY = { running: 'admin.stRunning', scheduled: 'admin.stScheduled', expired: 'admin.stExpired', off: 'admin.stOff' } as const

export function offerState(o: Pick<Offer, 'is_active' | 'starts_on' | 'ends_on'>, today = todayBrussels()): OfferState {
  if (!o.is_active) return 'off'
  if (o.ends_on < today) return 'expired'
  if (o.starts_on > today) return 'scheduled'
  return 'running'
}

/** Running offers of active shops only (also checked here: the admin can read every offer, and a page may stay open past midnight), ending soonest first. */
export function runningOffers(rows: Offer[], today = todayBrussels()): Offer[] {
  return rows
    .filter((o) => o.listing?.status === 'active' && offerState(o, today) === 'running')
    .sort((a, b) => a.ends_on.localeCompare(b.ends_on) || b.discount_percent - a.discount_percent || a.id - b.id)
}

export async function fetchRunningOffers(listingId?: number): Promise<Offer[]> {
  if (!supabase) return []
  const query = (cols: string) => {
    let q = supabase!.from('offers').select(cols).order('ends_on').limit(200)
    if (listingId) q = q.eq('listing_id', listingId)
    return q
  }
  let { data, error } = await query(OFFER_COLUMNS)
  for (const cols of OFFER_COLUMN_SETS.slice(1)) if (missingColumn(error)) ({ data, error } = await query(cols))
  if (missingTable(error)) return []
  if (error) throw error
  return runningOffers(data as unknown as Offer[])
}
