import { describe, expect, it } from 'vitest'
import { cityBySlug, formatPrayerTime, prayerTimes } from '../src/lib/prayer'
import { ramadanRange, ramadanState } from '../src/lib/ramadan'
import { isNewOffer } from '../src/lib/offers'
import { whatsappShareUrl } from '../src/lib/share'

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
  it('Ramadan 1448: 8 Feb – 8 Mar 2027 (Umm al-Qura), days left and iftar countdown', () => {
    expect(ramadanRange('2026-12-20')).toEqual({ start: '2027-02-08', end: '2027-03-08', year: 1448 })
    expect(ramadanState(bxl, 'mwl', new Date('2026-12-20T12:00:00Z'))).toMatchObject({ phase: 'before', daysLeft: 50 })
    expect(ramadanState(bxl, 'mwl', new Date('2027-02-10T12:00:00Z'))).toMatchObject({ phase: 'during', dayN: 3, next: { what: 'iftar' } })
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

describe('saved places on the phone', async () => {
  const { toggleSavedId } = await import('../src/lib/favorites')
  it('adds to the front and removes', () => {
    expect(toggleSavedId([], 5)).toEqual([5])
    expect(toggleSavedId([5, 2], 7)).toEqual([7, 5, 2])
    expect(toggleSavedId([7, 5, 2], 5)).toEqual([7, 2])
  })
})
