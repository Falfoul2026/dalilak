import { describe, expect, it } from 'vitest'
import { daysLeft, offerState, runningOffers, type Offer } from '../src/lib/offers'

const shop = { id: 1, slug: 'falfoul', name: 'M et Mme Falfoul', category: 'food', province: 'brussels', city: 'Bruxelles', logo_path: null, status: 'active' as const, premium_active: true }
const o = (p: Partial<Offer>): Offer => ({
  id: 1, listing_id: 1, title: 'x', discount_percent: 20, description: null, starts_on: '2026-12-01', ends_on: '2026-12-20', is_active: true, listing: shop, ...p,
})
const today = '2026-12-10'

describe('offer state', () => {
  it('follows the dates (start and end days included)', () => {
    expect(offerState(o({}), today)).toBe('running')
    expect(offerState(o({ starts_on: today }), today)).toBe('running')
    expect(offerState(o({ ends_on: today }), today)).toBe('running')
    expect(offerState(o({ ends_on: '2026-12-09' }), today)).toBe('expired')
    expect(offerState(o({ starts_on: '2026-12-11' }), today)).toBe('scheduled')
    expect(offerState(o({ is_active: false }), today)).toBe('off')
  })
  it('counts days left', () => {
    expect(daysLeft('2026-12-10', today)).toBe(0)
    expect(daysLeft('2026-12-13', today)).toBe(3)
    // across the end of daylight saving time
    expect(daysLeft('2026-11-02', '2026-10-20')).toBe(13)
  })
})

describe('running offers', () => {
  it('hides not started, expired, switched off and hidden shops; ending soonest first', () => {
    const rows = [
      o({ id: 1, ends_on: '2026-12-30' }),
      o({ id: 2, ends_on: '2026-12-12' }),
      o({ id: 3, starts_on: '2026-12-11' }),
      o({ id: 4, ends_on: '2026-12-09' }),
      o({ id: 5, is_active: false }),
      o({ id: 6, listing: { ...shop, status: 'hidden' } }),
      o({ id: 7, listing: null }),
      o({ id: 8, ends_on: '2026-12-12', discount_percent: 50 }),
    ]
    expect(runningOffers(rows, today).map((r) => r.id)).toEqual([8, 2, 1])
  })
})
