// Offers & discounts («عروض وخصومات»). The database only returns offers that are running today
// (active, shop active, today in Brussels between the start and end dates).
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
  listing: OfferShop | null
}

export const OFFER_COLUMNS =
  'id,listing_id,title,discount_percent,description,starts_on,ends_on,is_active,' +
  'listing:listings(id,slug,name,category,province,city,logo_path,status,premium_active)'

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
  let q = supabase.from('offers').select(OFFER_COLUMNS).order('ends_on').limit(200)
  if (listingId) q = q.eq('listing_id', listingId)
  const { data, error } = await q
  if (missingTable(error)) return []
  if (error) throw error
  return runningOffers(data as unknown as Offer[])
}
