import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { cityLabel, mainCity, provinceOfCity } from '../src/data/cities'
import { CITIES_ABROAD } from '../src/data/citiesAbroad'
import { COUNTRIES } from '../src/data/countries'
import { REGIONS, countryOfRegion } from '../src/data/provinces'
import ar from '../src/i18n/locales/ar.json'
import fr from '../src/i18n/locales/fr.json'
import nl from '../src/i18n/locales/nl.json'
import en from '../src/i18n/locales/en.json'
import { understand } from '../src/lib/askBruno'
import { countryOfPhone, hasSettlingPages, inCountry, intlPhone } from '../src/lib/country'

describe('Dalilak is for everyone', () => {
  it.each([['ar', ar], ['fr', fr], ['nl', nl], ['en', en]])('%s', (_l, d) => {
    for (const s of [d.app.name, d.app.tagline, d.home.value, d.bruno.welcomeText, d.invite.text]) expect(s).not.toMatch(/بلجيك|belgi|عربي|جالية|arab/i)
  })
  it('app and web manifest', () => {
    expect(readFileSync('vite.config.ts', 'utf8')).not.toMatch(/بلجيك/)
    expect(readFileSync('android/app/src/main/res/values/strings.xml', 'utf8')).toContain('<string name="app_name">دليلك</string>')
  })
})

describe('countries', () => {
  const sql = readFileSync('supabase/migrations/20261222000027_europe_regions.sql', 'utf8')
  it('every region has a name in each language, a main city, and is in the SQL', () => {
    for (const c of COUNTRIES) {
      for (const p of REGIONS[c.code]) {
        for (const d of [ar, fr, nl, en]) expect((d.provinces as Record<string, string>)[p], p).toBeTruthy()
        if (c.code === 'BE') continue
        expect(p.startsWith(`${c.code.toLowerCase()}-`)).toBe(true)
        expect(mainCity(p, 'fr'), p).toBeTruthy()
        expect(sql).toContain(`('${p}', '${c.code}'`)
      }
    }
  })
  it('knows cities in every spelling, and Belgian cities keep their region', () => {
    expect(cityLabel('75011 Paris', 'ar')).toBe('باريس')
    expect(cityLabel('1012 AB Amsterdam', 'ar')).toBe('أمستردام')
    expect(cityLabel('Köln', 'fr')).toBe('Cologne')
    expect(provinceOfCity('Milano')).toBe('it-lombardia')
    expect(provinceOfCity('Halle')).toBe('flemish-brabant')
    expect(provinceOfCity('1080 Molenbeek')).toBe('brussels')
    for (const c of CITIES_ABROAD) expect(countryOfRegion(provinceOfCity(c.fr)), c.fr).toBe(countryOfRegion(c.province))
  })
  it('lists ads, jobs and events in their country, unknown places everywhere', () => {
    expect(inCountry('Paris', 'FR')).toBe(true)
    expect(inCountry('Paris', 'BE')).toBe(false)
    expect(inCountry('Atlantis', 'BE')).toBe(true)
  })
  it('makes phone numbers abroad international', () => {
    expect(intlPhone('06 12 34 56 78', 'FR')).toBe('+33612345678')
    expect(intlPhone('+49 (0)30 123456', 'DE')).toBe('+4930123456')
    expect(intlPhone('612 345 678', 'ES')).toBe('+34612345678')
    expect(intlPhone('06 1234 5678', 'IT')).toBe('+390612345678')
    expect(intlPhone('0031 6 12345678', 'NL')).toBe('+31612345678')
    expect(intlPhone('0470 00 00 00', 'BE')).toBe('0470 00 00 00')
    expect(countryOfPhone('+33 6 12')).toBe('FR')
    expect(countryOfPhone('0470')).toBeNull()
  })
  it('Bruno understands cities of the chosen country and leaves out the Belgian pages', () => {
    expect(understand('بدي مطعم بباريس', 'FR')).toMatchObject({ category: 'food', province: 'fr-ile-de-france', rest: '' })
    expect(understand('restaurant in Berlin', 'DE')).toMatchObject({ category: 'food', province: 'de-berlin' })
    expect(understand('nice restaurant', 'BE').province).toBeNull()
    expect(understand('papiers commune', 'FR').pages).toEqual([])
  })
  it('offers the paperwork guide and newcomer steps in the Arabic interface only', () => {
    expect(hasSettlingPages('BE', 'ar')).toBe(true)
    expect(hasSettlingPages('BE', 'fr')).toBe(false)
    expect(hasSettlingPages('FR', 'ar')).toBe(false)
    expect(understand('papiers commune', 'BE', 'ar').pages).toEqual(['guide'])
    expect(understand('papiers commune', 'BE', 'fr').pages).toEqual([])
  })
})
