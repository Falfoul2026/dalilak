import { describe, expect, it } from 'vitest'
import { hasArabic, missingLangs, translateUrl, trText, withI18n } from '../src/lib/i18nText'

const i18n = { fr: { title: 'Restaurant à vendre' }, en: { title: 'Restaurant for sale', description: ' ' } }

describe('texts of ads and offers in the visitor’s language (0029)', () => {
  it('shows the translation, the original in Arabic', () => {
    expect(trText(i18n, 'title', 'مطعم للبيع', 'fr')).toBe('Restaurant à vendre')
    expect(trText(i18n, 'title', 'مطعم للبيع', 'ar')).toBe('مطعم للبيع')
  })
  it('gives another translated language before Arabic, and the original when there is nothing else', () => {
    expect(trText(i18n, 'title', 'مطعم للبيع', 'nl')).toBe('Restaurant for sale')
    expect(trText(i18n, 'title', 'مطعم للبيع', 'es')).toBe('Restaurant for sale')
    expect(trText(i18n, 'description', 'وصف', 'nl')).toBe('وصف')
    expect(trText(undefined, 'title', 'مطعم للبيع', 'fr')).toBe('مطعم للبيع')
    expect(trText({}, 'description', null, 'fr')).toBe('')
  })
  it('keeps a text that is not Arabic', () => {
    expect(trText({ en: { title: 'Sale' } }, 'title', 'Soldes', 'nl')).toBe('Soldes')
  })
  it('tells the admin what is missing', () => {
    expect(missingLangs(i18n, { title: 'مطعم للبيع' })).toEqual(['nl', 'de', 'es', 'it'])
    expect(missingLangs(i18n, { title: 'مطعم للبيع', description: 'وصف' })).toEqual(['fr', 'nl', 'en', 'de', 'es', 'it'])
    expect(missingLangs({}, { title: 'Falafel -20%', description: null })).toEqual([])
    expect(hasArabic('20% ، ٢٠')).toBe(false)
  })
  it('opens Google Translate in the right language', () => {
    expect(translateUrl('مطعم & بيت', 'nl')).toContain('tl=nl&op=translate&text=%D9%85')
    expect(translateUrl('a & b', 'fr')).toContain('a%20%26%20b')
  })
  it('works on a database without the new column', async () => {
    const asked: string[] = []
    const r = await withI18n('id,title', async (cols) => {
      asked.push(cols)
      return cols.includes('i18n') ? { data: null, error: { code: '42703' } } : { data: [1], error: null }
    })
    expect(r.data).toEqual([1])
    expect(asked).toEqual(['id,title,i18n', 'id,title'])
  })
})
