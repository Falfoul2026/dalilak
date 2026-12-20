// Bookings (customers), coupons (customers) and the shop dashboard (subscribed shops, private link).
import { supabase } from './supabase'
import type { Hours, Listing } from './types'

function db() {
  if (!supabase) throw new Error('supabase_not_configured')
  return supabase
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------
export interface BookingInput { name: string; phone: string; day: string; time: string; people?: number | null; note?: string }

export async function submitBooking(listingId: number, v: BookingInput): Promise<number> {
  const { data, error } = await db().rpc('submit_booking', { p_listing_id: listingId, p: v })
  if (error) throw error
  return data as number
}

/** Belgian or international number -> digits for wa.me (0470… -> 32470…). */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null
  let d = phone.replace(/[^\d+]/g, '')
  if (d.startsWith('+')) d = d.slice(1)
  else if (d.startsWith('00')) d = d.slice(2)
  else if (d.startsWith('0')) d = `32${d.slice(1)}`
  return /^\d{8,15}$/.test(d) ? d : null
}

export const waLink = (phone: string | null | undefined, text: string) => {
  const n = waNumber(phone)
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null
}

export const canBook = (l: Pick<Listing, 'premium_active' | 'booking_mode' | 'temp_closed' | 'status'>) =>
  l.status === 'active' && l.premium_active && Boolean(l.booking_mode && l.booking_mode !== 'off') && !l.temp_closed

// ---------------------------------------------------------------------------
// Coupons: one code per offer and per browser, shown as text and QR in the shop
// ---------------------------------------------------------------------------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function couponCode(offerId: number): string {
  const key = `dalilak.coupon.${offerId}`
  try {
    const old = localStorage.getItem(key)
    if (old && /^[A-Z0-9]{6}$/.test(old)) return old
  } catch { /* storage blocked */ }
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  const code = Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('')
  try { localStorage.setItem(key, code) } catch { /* new code next time */ }
  return code
}

// ---------------------------------------------------------------------------
// Shop dashboard
// ---------------------------------------------------------------------------
const KEY = 'dalilak.ownerKey'

export function ownerKey(): string | null {
  try { return localStorage.getItem(KEY) } catch { return null }
}
export function setOwnerKey(k: string | null) {
  try { if (k) localStorage.setItem(KEY, k); else localStorage.removeItem(KEY) } catch { /* ignore */ }
}

export type BookingStatus = 'new' | 'confirmed' | 'cancelled' | 'done'
export interface OwnerBooking {
  id: number; kind: 'table' | 'appointment'; name: string; phone: string; day: string; time_text: string
  people: number | null; note: string | null; status: BookingStatus; created_at: string
}
export interface OwnerOffer {
  id: number; title: string; discount_percent: number; description: string | null; starts_on: string; ends_on: string
  is_active: boolean; has_coupon: boolean; redeemed: number
}
export interface OwnerData {
  listing: {
    id: number; slug: string; name: string; phone: string | null; website: string | null
    description: Record<string, string>; offer_text: Record<string, string>; hours: Hours; temp_closed: boolean
    booking_mode: 'off' | 'table' | 'appointment'; premium_until: string | null
  }
  bookings: OwnerBooking[]
  offers: OwnerOffer[]
}

export async function ownerGet(key: string): Promise<OwnerData> {
  const { data, error } = await db().rpc('owner_get', { p_token: key })
  if (error) throw error
  return data as OwnerData
}

export interface OwnerInfo {
  phone: string; website: string; description: Record<string, string>; offer_text: Record<string, string>
  hours: Hours; temp_closed: boolean; booking_mode: 'off' | 'table' | 'appointment'
}
export async function ownerSave(key: string, v: OwnerInfo) {
  const { error } = await db().rpc('owner_save', { p_token: key, p: v })
  if (error) throw error
}
export async function ownerSetBooking(key: string, id: number, status: BookingStatus) {
  const { error } = await db().rpc('owner_set_booking', { p_token: key, p_id: id, p_status: status })
  if (error) throw error
}
export interface OwnerOfferInput {
  title: string; discount_percent: number; description: string; starts_on: string; ends_on: string; is_active: boolean; has_coupon: boolean
}
export async function ownerSaveOffer(key: string, id: number | null, v: OwnerOfferInput) {
  const { error } = await db().rpc('owner_save_offer', { p_token: key, p_id: id, p: v })
  if (error) throw error
}
export type RedeemResult = 'ok' | 'already_used' | 'bad_code' | 'not_running' | 'no_coupon'
export async function ownerRedeem(key: string, offerId: number, code: string): Promise<RedeemResult> {
  const { data, error } = await db().rpc('owner_redeem_coupon', { p_token: key, p_offer_id: offerId, p_code: code })
  if (error) throw error
  return data as RedeemResult
}

/** Why the dashboard refused: wrong/revoked link, or the subscription ended. */
export const ownerError = (e: unknown): 'no_access' | 'not_subscribed' | 'error' => {
  const m = (e as { message?: string })?.message ?? ''
  return m.includes('not_subscribed') ? 'not_subscribed' : m.includes('no_access') ? 'no_access' : 'error'
}
