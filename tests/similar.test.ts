import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { similarPlaces } from '../src/lib/similar'
import { isBelgianMobile } from '../src/lib/owner'

const p = (id: number, category: string, type_label: string, province: string, city: string) => ({ id, category, type_label, province, city })

describe('similar places', () => {
  const lune = p(20, 'food', 'مطعم لبناني', 'liege', 'Liège')
  const all = [
    lune, p(1, 'food', 'مطعم سوري', 'liege', 'Liège'), p(2, 'food', 'مطعم لبناني', 'liege', 'Ans'), p(3, 'food', 'مطعم لبناني', 'liege', 'Liège'),
    p(4, 'food', 'مطعم لبناني', 'brussels', 'Bruxelles'), p(5, 'meat', 'ملحمة', 'liege', 'Liège'),
  ]
  it('same kind first, then same town; never itself, another region or another category', () => {
    expect(similarPlaces(lune, all).map((x) => x.id)).toEqual([3, 2, 1])
    expect(similarPlaces(lune, all, 1).map((x) => x.id)).toEqual([3])
  })
  it('an accountant is no alternative for a lawyer', () => {
    const lawyer = p(1, 'legal', 'محامي', 'brussels', 'Bruxelles')
    expect(similarPlaces(lawyer, [p(2, 'legal', 'محاسب', 'brussels', 'Bruxelles'), p(3, 'legal', 'محامي', 'brussels', 'Ixelles')]).map((x) => x.id)).toEqual([3])
  })
})

describe('WhatsApp question', () => {
  it('only for Belgian mobile numbers', () => {
    for (const n of ['0465 96 94 94', '+32 465 96 94 94', '0032465969494']) expect(isBelgianMobile(n), n).toBe(true)
    for (const n of ['04 254 34 79', '02 217 65 94', '+33 6 12 34 56 78', '', null]) expect(isBelgianMobile(n), String(n)).toBe(false)
  })
})

describe('shop details from their websites (SQL snippet)', () => {
  const sql = readFileSync('supabase/snippets/shop-details-from-websites.sql', 'utf8')
  const texts = [...sql.matchAll(/'(\{"ar": (?:[^']|'')*\})'/g)].map((m) => JSON.parse(m[1].replaceAll("''", "'")) as Record<string, string>)
  it('has every language, short enough for a free page', () => {
    expect(texts.length).toBeGreaterThan(30)
    for (const d of texts) {
      expect(Object.keys(d)).toEqual(['ar', 'fr', 'nl', 'en'])
      for (const v of Object.values(d)) expect(v.length, v).toBeLessThanOrEqual(160)
    }
  })
})
