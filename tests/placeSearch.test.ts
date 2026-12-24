import { describe, expect, it } from 'vitest'
import data from '../data/dalilak-data.json'
import { provinceOfCity } from '../src/data/cities'
import { chooseByKind, kindsInSearch } from '../src/lib/placeSearch'
import type { Filters, Listing } from '../src/lib/types'

interface Raw { id: number; n: string; c: string; p: string; city: string | null; t: string; a: string | null }
const ALL = (data as Raw[]).map((x) => ({ id: x.id, name: x.n, category: x.c, type_label: x.t, province: provinceOfCity(x.p), city: x.city, address: x.a }) as unknown as Listing)
const search = (q: string, f: Partial<Filters> = {}) => {
  const filters: Filters = { q, category: null, province: null, ...f }
  const s = kindsInSearch(filters, 'BE', 'ar')
  return s && chooseByKind(s.q, filters, ALL.filter((l) => s.categories.includes(l.category)))
}
const types = (q: string, f?: Partial<Filters>) => [...new Set(search(q, f)?.found.places.map((p) => p.type_label))]

describe('search on Home by kind of place', () => {
  it('an accountant is not a lawyer, a mosque is not an association', () => {
    expect(types('محاسب')).toEqual(['محاسب'])
    expect(types('محاسب قانوني')).toEqual(['محاسب'])
    expect(types('مترجم قانوني')).toEqual(['مترجم'])
    expect(types('مساجد')).not.toContain('جمعية أو مدرسة')
  })
  it('names and unknown words go to the text search', () => {
    for (const q of ['', 'Falfoul', 'بنك', "Restaurant O'Syrie"]) expect(search(q), q).toBeNull()
    expect(search('مسجد', { category: 'food' })).toBeNull()
  })
  it('the region filter is strict, a place in the text may be widened', () => {
    expect(search('محاسب', { province: 'antwerp' })!.found.places).toEqual([])
    expect(search('محاسب بأنتويرب')!.found).toMatchObject({ where: 'wider' })
    const s = search('مسجد', { province: 'liege' })!
    expect(s.found.places.length).toBeGreaterThan(5)
    for (const p of s.found.places) expect(p.province).toBe('liege')
  })
})
