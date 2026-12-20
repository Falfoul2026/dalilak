import { describe, expect, it } from 'vitest'
import { distanceKm, distanceParts, matchesQuery, sortByDistance } from '../src/lib/nearby'
import { cityBySlug, formatPrayerTime, nextPrayer, prayerTimes } from '../src/lib/prayer'
import { isNewOffer } from '../src/lib/offers'
import { whatsappShareUrl } from '../src/lib/share'
import type { Listing } from '../src/lib/types'

const L = (id: number, lat: number | null, lng: number | null, name = `p${id}`) => ({ id, lat, lng, name, type_label: null, city: null, address: null } as unknown as Listing)

describe('near me', () => {
  it('distance Brussels–Antwerp is about 41 km', () => {
    expect(distanceKm({ lat: 50.8467, lng: 4.3525 }, { lat: 51.2194, lng: 4.4025 })).toBeGreaterThan(40)
    expect(distanceKm({ lat: 50.8467, lng: 4.3525 }, { lat: 51.2194, lng: 4.4025 })).toBeLessThan(43)
  })
  it('sorts by distance only and skips places without coordinates', () => {
    const rows = [L(1, 51.2, 4.4), L(2, null, null), L(3, 50.85, 4.35)]
    expect(sortByDistance(rows, { lat: 50.846, lng: 4.352 }).map((l) => l.id)).toEqual([3, 1])
  })
  it('formats distances', () => {
    expect(distanceParts(0.42)).toEqual({ unit: 'm', d: '400' })
    expect(distanceParts(3.456)).toEqual({ unit: 'km', d: '3.5' })
    expect(distanceParts(41.2)).toEqual({ unit: 'km', d: '41' })
  })
  it('search box matches name loosely', () => {
    expect(matchesQuery(L(1, 0, 0, 'Baladi Bruxelles'), 'balad')).toBe(true)
    expect(matchesQuery(L(1, 0, 0, 'Baladi'), 'xyz')).toBe(false)
  })
})

describe('prayer times', () => {
  const bxl = cityBySlug('brussels')
  it('Brussels, 20 Dec 2026, Muslim World League (within a few minutes of published tables)', () => {
    const t = prayerTimes(bxl, 'mwl', '2026-12-20')
    expect(formatPrayerTime(t.fajr)).toBe('06:40')
    expect(formatPrayerTime(t.dhuhr)).toBe('12:41')
    expect(formatPrayerTime(t.maghrib)).toBe('16:38')
  })
  it('has times in midsummer too (high-latitude rule)', () => {
    const t = prayerTimes(bxl, 'mwl', '2026-06-21')
    expect(t.fajr < t.sunrise && t.maghrib < t.isha).toBe(true)
  })
  it('next prayer: Asr in the afternoon, tomorrow Fajr after Isha', () => {
    expect(nextPrayer(bxl, 'mwl', new Date('2026-12-20T13:00:00Z')).name).toBe('asr')
    const late = nextPrayer(bxl, 'mwl', new Date('2026-12-20T22:00:00Z'))
    expect(late).toMatchObject({ name: 'fajr', tomorrow: true })
    expect(formatPrayerTime(late.at)).toBe('06:40')
  })
})

describe('offers & sharing', () => {
  it('«جديد» for 3 days from the start date', () => {
    expect(isNewOffer({ starts_on: '2026-12-20' }, '2026-12-20')).toBe(true)
    expect(isNewOffer({ starts_on: '2026-12-18' }, '2026-12-20')).toBe(true)
    expect(isNewOffer({ starts_on: '2026-12-17' }, '2026-12-20')).toBe(false)
  })
  it('WhatsApp link carries text and address', () => {
    expect(whatsappShareUrl('خصم 20%', 'https://x.be/l/a')).toBe(`https://wa.me/?text=${encodeURIComponent('خصم 20%\nhttps://x.be/l/a')}`)
  })
})
