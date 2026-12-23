import { describe, expect, it } from 'vitest'
import { normalize, understand } from '../src/lib/askBruno'

describe('askBruno.understand', () => {
  it('Arabic: category + city, prefixes and spelling variants', () => {
    expect(understand('بدي مطعم سوري ببروكسل')).toMatchObject({ category: 'food', province: 'brussels', rest: 'سوري' })
    expect(understand('وين في حلّاق منيح بأنتويرب؟')).toMatchObject({ category: 'beauty', province: 'antwerp' })
    expect(understand('بدي محامي للإقامة')).toMatchObject({ category: 'legal', pages: ['guide'] })
    expect(understand('بدي شقة للإيجار بغنت')).toMatchObject({ category: null, province: 'east-flanders', pages: ['housing'] })
  })
  it('French, Dutch and English', () => {
    expect(understand('Je cherche une boucherie halal à Liège')).toMatchObject({ category: 'meat', province: 'liege' })
    expect(understand('Ik zoek een tandarts in Brussel')).toMatchObject({ category: 'doc', province: 'brussels' })
    expect(understand('I need a job')).toMatchObject({ category: null, pages: ['jobs'], rest: '' })
    expect(understand('any discounts on shawarma?').category).toBe('food')
    expect(understand('any discounts on shawarma?').pages).toContain('offers')
  })
  it('German, Spanish and Italian', () => {
    expect(understand('Ich suche einen Zahnarzt in Brüssel')).toMatchObject({ category: 'doc', province: 'brussels', rest: '' })
    expect(understand('Carnicería halal en Lieja')).toMatchObject({ category: 'meat', province: 'liege', rest: '' })
    expect(understand('Mi serve un avvocato')).toMatchObject({ category: 'legal', rest: '' })
    expect(understand('Busco piso en Amberes')).toMatchObject({ category: null, province: 'antwerp', pages: ['housing'], rest: '' })
    expect(understand('ristorante in vendita').pages).toContain('shops')
    expect(understand('Casablanca').pages).toEqual([])
  })
  it('unknown words stay as a text search (a shop name)', () => {
    expect(understand('Falfoul')).toMatchObject({ category: null, rest: 'falfoul' })
  })
  it('normalize', () => {
    expect(normalize('  Liège, أهلاً!  ')).toBe('liege اهلا')
  })
})
