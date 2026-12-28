// Verified reviews (migration 0025): only after a real visit proven by a booking check-in or a redeemed coupon.
// Public reviews are only those Yousef approved. Loaded in the browser only.
import { supabase } from './supabase'
import { serverVisitCode } from './owner'

export interface VerifiedReview {
  id: number
  listing_id: number
  proof_kind: 'booking' | 'coupon'
  visited_on: string
  stars: number
  body: string | null
  author_name: string | null
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}
const COLS = 'id,listing_id,proof_kind,visited_on,stars,body,author_name,status,created_at'

const missingTable = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|Could not find the table/i.test(e.message ?? '')))

/** The review link for a visit code (shown with the booking code and the coupon). */
export const reviewPath = (code: string) => `/review?code=${encodeURIComponent(code)}`

export async function fetchVerifiedReviews(listingId: number): Promise<VerifiedReview[]> {
  if (!supabase) return []
  const { data, error } = await supabase.from('verified_reviews').select(COLS)
    .eq('listing_id', listingId).eq('status', 'approved').order('created_at', { ascending: false }).limit(50)
  if (missingTable(error)) return []
  if (error) throw error
  return data as unknown as VerifiedReview[]
}

export function averageStars(rows: Pick<VerifiedReview, 'stars'>[]): number | null {
  return rows.length ? Math.round((rows.reduce((s, r) => s + r.stars, 0) / rows.length) * 10) / 10 : null
}

export type ReviewError = 'bad_code' | 'bad_stars' | 'not_found' | 'not_visited' | 'too_old' | 'already_reviewed' | 'too_long' | 'unknown'
export const REVIEW_ERRORS: ReviewError[] = ['bad_code', 'bad_stars', 'not_found', 'not_visited', 'too_old', 'already_reviewed', 'too_long']

export async function submitVerifiedReview(code: string, stars: number, body: string, name: string): Promise<{ listing: string; slug: string }> {
  if (!supabase) throw new Error('unknown')
  const { data, error } = await supabase.rpc('submit_verified_review', { p_code: serverVisitCode(code), p_stars: stars, p_body: body, p_name: name })
  if (error) {
    const known = REVIEW_ERRORS.find((k) => error.message.includes(k))
    throw new Error(known ?? 'unknown')
  }
  return data as { listing: string; slug: string }
}

// ---- admin (/admin/reviews) ----
export async function adminAllReviews(): Promise<(VerifiedReview & { listing: { name: string; slug: string } | null })[]> {
  const { data, error } = await supabase!.from('verified_reviews').select(`${COLS},listing:listings(name,slug)`)
    .order('created_at', { ascending: false }).limit(300)
  if (missingTable(error)) return []
  if (error) throw error
  return data as unknown as (VerifiedReview & { listing: { name: string; slug: string } | null })[]
}
export async function adminSetReview(id: number, status: VerifiedReview['status']) {
  const { error } = await supabase!.rpc('admin_set_verified_review', { p_id: id, p_status: status })
  if (error) throw error
}
export async function adminDeleteReview(id: number) {
  const { error } = await supabase!.rpc('admin_delete_verified_review', { p_id: id })
  if (error) throw error
}
