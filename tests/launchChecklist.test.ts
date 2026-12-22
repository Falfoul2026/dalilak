import { describe, expect, it } from 'vitest'
import i18n from '../src/i18n/locales/ar.json'
import { reviewsText } from '../src/components/Stars'
import { cityLabel, countCities, inRegion, provinceOfCity, unknownCities } from '../src/data/cities'
import { detailRows, isValuable } from '../src/lib/adDetails'
import { houseAds } from '../src/lib/banners'
import data from '../data/dalilak-data.json'

describe('one spelling per city', () => {
  it('shows every spelling in the visitor language', () => {
    for (const s of ['Molenbeek-Saint-Jean', 'Sint-Jans-Molenbeek', 'molenbeek', '1080 Molenbeek', 'مولنبيك']) {
      expect(cityLabel(s, 'ar')).toBe('مولنبيك')
      expect(cityLabel(s, 'nl')).toBe('Sint-Jans-Molenbeek')
    }
    expect(cityLabel('Atlantis', 'ar')).toBe('Atlantis')
    expect(cityLabel(null, 'fr')).toBe('')
    expect(countCities(['Anvers', 'Antwerpen', 'أنتويرب', null, 'Atlantis'])).toBe(2)
  })
  it('puts cities in the right region of the filter, and keeps unknown places', () => {
    expect(provinceOfCity('Schaarbeek')).toBe('brussels')
    expect(inRegion('Gent', 'east-flanders')).toBe(true)
    expect(inRegion('Gent', 'brussels')).toBe(false)
    expect(inRegion('Atlantis', 'Atlantis')).toBe(true)
    expect(inRegion('Atlantis', null)).toBe(true)
    expect(unknownCities(['Gent', 'Atlantis ', 'Atlantis'])).toEqual(['Atlantis'])
  })
  it('has an Arabic name for every city of the directory', () => {
    const rows = (data as unknown as { listings?: { city: string | null }[] }).listings ?? (data as unknown as { city: string | null }[])
    const latin = [...new Set(rows.map((l) => cityLabel(l.city, 'ar')))].filter((c) => /[a-z]/i.test(c))
    expect(latin).toEqual([])
  })
})

describe('Google rating line', () => {
  const t = ((k: string, v?: { count?: string }) => {
    const s = (i18n.list as Record<string, string>)[k.replace('list.', '')]
    return s.replace('{{count}}', v?.count ?? '')
  }) as never
  it('uses the Arabic counted forms', () => {
    expect(reviewsText(t, 1, 'ar')).toBe('مراجعة وحدة')
    expect(reviewsText(t, 2, 'ar')).toBe('مراجعتين')
    expect(reviewsText(t, 7, 'ar')).toBe('7 مراجعات')
    expect(reviewsText(t, 45, 'ar')).toBe('45 مراجعة')
    expect(reviewsText(t, 2701, 'ar')).toBe('2,701 مراجعة')
  })
})

describe('our own ads in free places', () => {
  it('shows at most one empty ad space, never on the first screen', () => {
    for (let sold = 0; sold <= 5; sold++) {
      const h = houseAds(sold)
      expect(h.filter((x) => x === 'ad').length).toBeLessThanOrEqual(1)
      expect(h.filter((x) => x === 'add').length).toBeLessThanOrEqual(1)
      expect(h.slice(0, Math.max(2, sold)).every((x) => x === null)).toBe(true)
    }
    expect(houseAds(0)).toEqual([null, null, 'add', null, 'ad'])
    expect(houseAds(5)).toEqual([null, null, null, null, null])
  })
})

describe('ad details', () => {
  it('knows which ads need photos and a seller', () => {
    expect(isValuable('business', null)).toBe(true)
    expect(isValuable('other', 999)).toBe(false)
    expect(isValuable('furniture', 1000)).toBe(true)
  })
  it('shows only filled-in details of the category', () => {
    expect(detailRows('cars', { km: '90000', year: '2016', rent: '5', fuel: ' ' })).toEqual([['year', '2016'], ['km', '90000']])
  })
})
