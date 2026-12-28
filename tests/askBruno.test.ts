import { describe, expect, it } from 'vitest'
import data from '../data/dalilak-data.json'
import { provinceOfCity } from '../src/data/cities'
import { fixTypos, normalize, pickPlaces, sound, understand, type PlaceText } from '../src/lib/askBruno'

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
  it('unknown words stay as a text search (a shop name)', () => {
    expect(understand('Falfoul')).toMatchObject({ category: null, rest: 'falfoul' })
  })
  it('normalize', () => {
    expect(normalize('  Liège, أهلاً!  ')).toBe('liege اهلا')
  })
})

interface Raw { id: number; n: string; c: string; p: string; city: string | null; t: string; a: string | null; d?: string }
const PLACES: PlaceText[] = (data as Raw[]).map((x) => ({
  id: x.id, name: x.n, category: x.c, type_label: x.t, province: provinceOfCity(x.p) ?? provinceOfCity(x.city) ?? x.p, city: x.city, address: x.a,
  description: x.d ? { ar: x.d } : null,
}))
const ask = (text: string) => { const q = understand(text); return { q, ...pickPlaces(q, PLACES) } }
const types = (text: string) => [...new Set(ask(text).places.map((p) => p.type_label))]

describe('askBruno.pickPlaces, on the imported places', () => {
  it('a mosque is a mosque, not an association (Yousef, 24 Dec 2026)', () => {
    for (const q of ['مسجد', 'مساجد', 'وين أقرب جامع', 'المساجد', 'mosquée', 'moskee', 'mosque', 'where can I pray']) {
      const { places } = ask(q)
      expect(places.length, q).toBeGreaterThanOrEqual(40)
      for (const p of places) expect(`${p.type_label} ${p.name}`, q).toMatch(/مسجد|moskee/i)
    }
    expect(types('جمعيات خيرية')).not.toContain('مسجد')
  })
  it('an accountant is not a lawyer', () => {
    for (const q of ['محاسب', 'محاسب عربي', 'بدي محاسبين', 'مكتب محاسبة ببروكسل', 'comptable', 'fiduciaire', 'boekhouder', 'accountant']) expect(types(q), q).toEqual(['محاسب'])
    for (const q of ['محامي', 'محامين', 'محامي طلاق', 'avocat', 'advocaat', 'lawyer']) expect(types(q), q).toEqual(['محامي'])
    expect(types('مترجم محلف')).toEqual(['مترجم'])
  })
  it('two kinds in one question: the first answers show both', () => {
    expect(ask('محاسب أو محامي').places.slice(0, 2).map((p) => p.type_label)).toEqual(['محاسب', 'محامي'])
  })
  it('doctors by speciality', () => {
    expect(types('دكتور أسنان')).toEqual(['طبيب أسنان'])
    expect(types('أخصائي نفسي')).toEqual(['أخصائي نفسي'])
    expect(types('طبيب أطفال')).toEqual(['نساء وأطفال'])
    expect(types('دكتور')).not.toContain('طبيب أسنان')
    expect(types('دكتور')).not.toContain('أخصائي نفسي')
    expect(ask('دكتور عيون').missing.map((w) => w.raw)).toEqual(['عيون'])
  })
  it('a kind that is not in the directory gives nothing, never something else', () => {
    for (const q of ['صيدلية', 'مستشفى', 'جامعة', 'بنك', 'taxi']) expect(ask(q).places, q).toEqual([])
  })
  it('food: descriptions, dishes and names written in Arabic', () => {
    expect(ask('منسف').places.map((p) => p.id)).toEqual([1])
    expect(ask('مطعم فلفول').places.map((p) => p.id)).toContain(1)
    expect(ask('مطعم بلدي').places.map((p) => p.name)).toEqual(['Baladi'])
    expect(types('مطعم لبناني')).toContain('مطعم لبناني')
    expect(types('مطعم لبناني')).not.toContain('مطعم سوري')
    expect(ask('شاورما')).toMatchObject({ q: { category: 'food' }, missing: [{ raw: 'شاورما' }] })
    expect(ask('halal restaurant').q.category).toBe('food')
    for (const p of ask('ملحمة حلال').places) expect(normalize(`${p.type_label} ${p.name}`)).toMatch(/ملحمه|boucherie/)
  })
  it('communes, postcodes, and a wider place only when there is nothing there', () => {
    for (const q of ['مسجد بمولنبيك', 'mosquée à Molenbeek', 'مسجد 1080']) expect(ask(q), q).toMatchObject({ where: 'asked', q: { city: 'Molenbeek-Saint-Jean', province: 'brussels' } })
    expect(ask('مسجد سان جيل').q.city).toBe('Saint-Gilles')
    const far = ask('محاسب بأنتويرب')
    expect(far.where).toBe('wider')
    expect(far.places).toHaveLength(1)
    expect(understand('جيت جديد على بلجيكا')).toMatchObject({ province: null, pages: ['newcomer'] })
  })
})

describe('askBruno: pages and mistakes', () => {
  it('a job or a business for sale is not a restaurant', () => {
    for (const q of ['شغل بمطعم', 'مطعم بدو موظفين']) expect(understand(q), q).toMatchObject({ kinds: [], pages: ['jobs'] })
    expect(understand('مطعم للبيع').kinds).toEqual([])
    expect(understand('avocat droit du travail').kinds).toEqual(['lawyer'])
    expect(understand('محامي عمل')).toMatchObject({ kinds: ['lawyer'], pages: [] })
  })
  it('hello and thanks are not searched', () => {
    for (const q of ['مرحبا', 'شكراً برونو', 'السلام عليكم', 'bonjour']) expect(understand(q), q).toMatchObject({ kinds: [], pages: [], words: [] })
  })
  it('typing mistakes', () => {
    const fix = (s: string) => fixTypos(s, understand(s))
    expect(fix('مسجذ ببروكسل')).toBe('مسجد ببروكسل')
    expect(understand('restorant').kinds).toEqual(['food'])
    expect(understand(fix('advokaat') ?? '').kinds).toEqual(['lawyer'])
    expect(fix('جامعة')).toBeNull()
    expect(fix('Carrefour')).toBeNull()
  })
  it('sound', () => {
    expect(sound('بلدي')).toBe(sound('baladi'))
    expect(sound('فلفول')).toBe(sound('falfoul'))
  })
  it('German, Spanish and Italian', () => {
    expect(understand('Ich suche einen Zahnarzt in Brüssel')).toMatchObject({ category: 'doc', province: 'brussels', rest: '' })
    expect(understand('Carnicería halal en Lieja')).toMatchObject({ category: 'meat', province: 'liege', rest: '' })
    expect(understand('Mi serve un avvocato')).toMatchObject({ category: 'legal', rest: '' })
    expect(understand('Busco piso en Amberes')).toMatchObject({ category: null, province: 'antwerp', pages: ['housing'], rest: '' })
    expect(understand('ristorante in vendita').pages).toContain('shops')
    expect(understand('Casablanca').pages).toEqual([])
  })
})

describe('hijama and Arabic lessons (tester feedback, 24 Dec 2026)', () => {
  const place = (id: number, name: string, category: string, type_label: string): PlaceText => ({ id, name, category, type_label, province: 'brussels', city: 'Bruxelles', address: null })
  const all = [...PLACES, place(9001, 'Hijama Bruxelles', 'doc', 'حجامة'), place(9002, 'Centre Médical Les Jasmins', 'doc', 'حجامة'), place(9003, 'École arabe ACBB', 'edu', 'تعليم العربي')]
  const ids = (text: string) => { const q = understand(text); return pickPlaces(q, all).places.map((p) => p.id) }
  it('hijama gives only hijama, and a doctor is not hijama', () => {
    for (const q of ['حجامة', 'بدي أعمل حجامة ببروكسل', 'وين في حجامه', 'hijama', 'où faire la hijama', 'cupping']) expect(ids(q), q).toEqual([9001, 9002])
    for (const q of ['دكتور', 'médecin']) expect(ids(q), q).not.toContain(9002)
  })
  it('Arabic lessons are found in every language', () => {
    for (const q of ['تعليم عربي', 'بدي مدرسة عربي للأولاد', 'دروس عربي', "cours d'arabe", "école pour apprendre l'arabe", 'école arabe', 'Arabische les', 'learn Arabic', 'Arabic lessons']) expect(ids(q), q).toContain(9003)
    expect(ids("cours d'arabe à Bruxelles")).toEqual([9003])
  })
  it('«عربي» with another kind is still only the language spoken', () => {
    expect(ids('دكتور عربي')).not.toContain(9003)
    expect(ids('مسجد')).not.toContain(9003)
  })
})
