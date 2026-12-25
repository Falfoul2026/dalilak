import { describe, expect, it } from 'vitest'
import { bannerPlace, bannerSlots, buildWhatsappUrl, parseWhatsappUrl, shopLink, shopSlugFromLink, sortBanners, type Banner } from '../src/lib/banners'
import { bannerState } from '../src/lib/admin'

const b = (p: Partial<Banner>): Banner => ({ id: 1, title: 'x', image_path: '1/a.webp', link_url: null, starts_on: null, ends_on: null, is_visible: true, sort_order: 0, ...p })

describe('banner links', () => {
  it('round-trips WhatsApp links', () => {
    const url = buildWhatsappUrl('+32 470 00 00 00', 'مرحبا')
    expect(url).toBe('https://wa.me/32470000000?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7')
    expect(parseWhatsappUrl(url)).toEqual({ number: '32470000000', message: 'مرحبا' })
    expect(buildWhatsappUrl('0032470000000', '')).toBe('https://wa.me/32470000000')
    expect(parseWhatsappUrl('https://example.be')).toBeNull()
  })
})

describe('banner state', () => {
  const today = '2026-12-10'
  it('follows the dates', () => {
    expect(bannerState(b({}), today)).toBe('running')
    expect(bannerState(b({ ends_on: '2026-12-10' }), today)).toBe('running')
    expect(bannerState(b({ ends_on: '2026-12-09' }), today)).toBe('expired')
    expect(bannerState(b({ starts_on: '2026-12-11' }), today)).toBe('scheduled')
    expect(bannerState(b({ is_visible: false }), today)).toBe('hidden')
    expect(bannerState(b({ image_path: null }), today)).toBe('noimage')
  })
})

describe('banner places', () => {
  it('puts the newest banner in place 1 and moves older ones down', () => {
    const list = sortBanners([b({ id: 1 }), b({ id: 3 }), b({ id: 2 })])
    expect(list.map((x) => x.id)).toEqual([3, 2, 1])
    expect(bannerSlots(list, 8).slice(0, 3).map((s) => s.map((x) => x.id))).toEqual([[3], [2], [1]])
  })
  it('lets a higher sort_order (new banner or moved by the admin) win', () => {
    expect(sortBanners([b({ id: 5 }), b({ id: 1, sort_order: 2 }), b({ id: 2, sort_order: 1 })]).map((x) => x.id)).toEqual([1, 2, 5])
  })
  it('numbers places 1–8 (5 at the top + 3 in the list) and shares them after 8 ads', () => {
    expect([0, 1, 4, 7, 8, 9].map((i) => bannerPlace(i))).toEqual([1, 2, 5, 8, 1, 2])
  })
})

describe('banner shop link', () => {
  it('round-trips a Dalilak shop page and ignores other sites', () => {
    expect(shopSlugFromLink(shopLink('m-et-mme-falfoul'))).toBe('m-et-mme-falfoul')
    expect(shopSlugFromLink('https://falfoul2026.github.io/dalilak/l/baladi')).toBe('baladi')
    expect(shopSlugFromLink('https://shuhon.com/l/baladi/')).toBe('baladi')
    expect(shopSlugFromLink('https://example.com/l/baladi')).toBeNull()
    expect(shopSlugFromLink('https://wa.me/32470000000')).toBeNull()
    expect(shopSlugFromLink(null)).toBeNull()
  })
})
