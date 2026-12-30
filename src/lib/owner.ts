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

/** Saves the request. Returns its id and check-in code (the code is null before migration 0023). */
export async function submitBooking(listingId: number, v: BookingInput): Promise<{ id: number; code: string | null }> {
  const { data, error } = await db().rpc('submit_booking', { p_listing_id: listingId, p: v })
  if (error) throw error
  return typeof data === 'number' ? { id: data, code: null } : (data as { id: number; code: string })
}

/** Text inside the booking QR code. The shop's dashboard accepts it or just the 6 characters. */
export const bookingQrText = (code: string) => `SHUHON-B-${code}`
export const couponQrText = (offerId: number, code: string) => `SHUHON-${offerId}-${code}`

/** Codes start with the app's name. The database (0023, 0025) knows only the first name, DALILAK, and codes made
 *  before the rename (Dec 2026) carry it, so both spellings become the one the database reads. */
export const serverVisitCode = (raw: string) => raw.trim().toUpperCase().replace(/^SHUHON-/, 'DALILAK-')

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

/** A Belgian mobile number (04xx xx xx xx): WhatsApp is possible there. Fixed lines (Liège is 04 xxx xx xx) are shorter. */
export const isBelgianMobile = (phone: string | null | undefined) => /^324\d{8}$/.test(waNumber(phone) ?? '')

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
  checkin_code?: string; checked_in_at?: string | null; checked_in_people?: number | null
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
    booking_terms_accepted_at?: string | null
  }
  /** Per-person booking fee and this month's total so far (0023). */
  booking_fee?: { per_person: number; month_people: number; month_total: number }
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
  hours: Hours; temp_closed: boolean; booking_mode: 'off' | 'table' | 'appointment'; accept_booking_terms?: boolean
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

export type CheckinResult = 'ok' | 'already' | 'not_found' | 'cancelled'
export async function ownerCheckin(key: string, code: string, people: number | null): Promise<{ result: CheckinResult; booking?: OwnerBooking }> {
  const { data, error } = await db().rpc('owner_checkin', { p_token: key, p_code: code, p_people: people })
  if (error) throw error
  return data as { result: CheckinResult; booking?: OwnerBooking }
}
