import { describe, expect, it } from 'vitest'
import ar from '../src/i18n/locales/ar.json'
import fr from '../src/i18n/locales/fr.json'
import nl from '../src/i18n/locales/nl.json'
import en from '../src/i18n/locales/en.json'
import de from '../src/i18n/locales/de.json'
import es from '../src/i18n/locales/es.json'
import it_ from '../src/i18n/locales/it.json'
import { LANGS, localePath, splitLocale } from '../src/i18n/langs'
import { TYPE_LABELS } from '../src/data/typeLabels'
import data from '../data/dalilak-data.json'

const keys = (o: object, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]))

describe('translations', () => {
  const base = keys(ar).sort()
  it.each([['fr', fr], ['nl', nl], ['en', en]])('%s has exactly the Arabic keys', (_l, loc) => {
    expect(keys(loc).sort()).toEqual(base)
  })
  it.each([['de', de], ['es', es], ['it', it_]])('%s has every key except the admin pages', (_l, loc) => {
    expect(keys(loc).sort()).toEqual(base.filter((k) => !k.startsWith('admin.')))
  })
  it('keeps every {{placeholder}}', () => {
    const flat = (o: object, p = ''): [string, string][] =>
      Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)] as [string, string]]))
    const holes = (s: string) => [...new Set(s.match(/\{\{\w+\}\}/g) ?? [])].sort()
    const source = new Map(flat(en))
    for (const loc of [de, es, it_]) for (const [k, v] of flat(loc)) expect(holes(v), k).toEqual(holes(source.get(k)!))
  })
  it('no empty strings', () => {
    for (const loc of [ar, fr, nl, en, de, es, it_]) {
      const flat = JSON.stringify(loc)
      expect(flat).not.toMatch(/:""/)
    }
  })
  it('every business type in the data has a label in every language', () => {
    const types = new Set((data as { t?: string }[]).map((d) => d.t).filter(Boolean) as string[])
    for (const t of types) for (const l of LANGS) if (l !== 'ar') expect(TYPE_LABELS[t]?.[l], `${t} ${l}`).toBeTruthy()
  })
})

describe('locale paths', () => {
  it('arabic has no prefix', () => {
    expect(localePath('ar', '/')).toBe('/')
    expect(localePath('ar', '/top')).toBe('/top')
    expect(localePath('fr', '/')).toBe('/fr')
    expect(localePath('nl', '/top')).toBe('/nl/top')
  })
  it('splits the language from the path', () => {
    expect(splitLocale('/fr/top')).toEqual({ lang: 'fr', rest: '/top' })
    expect(splitLocale('/en')).toEqual({ lang: 'en', rest: '/' })
    expect(splitLocale('/de/top')).toEqual({ lang: 'de', rest: '/top' })
    expect(splitLocale('/it')).toEqual({ lang: 'it', rest: '/' })
    expect(splitLocale('/ar')).toEqual({ lang: 'ar', rest: '/ar' })
    expect(splitLocale('/top')).toEqual({ lang: 'ar', rest: '/top' })
    expect(splitLocale('/french-fries')).toEqual({ lang: 'ar', rest: '/french-fries' })
  })
})
