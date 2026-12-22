import { describe, expect, it } from 'vitest'
import { understand } from '../src/lib/askBruno'
import { DEFAULT_SETTINGS, shopPackageFee } from '../src/lib/fees'
import { headerSearchKind } from '../src/lib/headerSearch'
import { SHOP_SALE_CATEGORIES } from '../src/lib/market'

describe('businesses for sale', () => {
  it('shows only the business ads', () => {
    expect(SHOP_SALE_CATEGORIES.map((c) => c.slug)).toEqual(['business'])
    expect(headerSearchKind('/shops-for-sale')).toBe('shops')
    expect(headerSearchKind('/shops-for-sale/sell')).toBeNull()
  })
  it('the package is the sum of the normal prices', () => {
    expect(shopPackageFee(null, DEFAULT_SETTINGS)).toBe(200) // 35 ad + 15 featured + 150 video
    expect(shopPackageFee(80000, DEFAULT_SETTINGS)).toBe(200)
    expect(shopPackageFee(150000, DEFAULT_SETTINGS)).toBe(265)
  })
  it('Bruno finds the page, and does not offer it for an ordinary shop or restaurant', () => {
    for (const q of ['بدي أبيع محل', 'في مطعم للبيع ببروكسل؟', 'محلات للتسليم', 'restaurant à remettre', 'zaak over te nemen', 'restaurant for sale']) {
      expect(understand(q).pages, q).toContain('shops')
    }
    for (const q of ['محل شاورما', 'مطعم سوري', 'restaurant', 'barber']) expect(understand(q).pages, q).not.toContain('shops')
  })
})
