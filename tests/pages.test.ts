import { describe, expect, it } from 'vitest'
import { siteHref, stripBase } from '../src/i18n/langs'
import { buildSitemap } from '../scripts/sitemap'
import { renderContactMail } from '../scripts/lib/contactMail'

describe('GitHub Pages folder', () => {
  it('strips the folder from window.location paths', () => {
    expect(stripBase('/dalilak', '/dalilak')).toBe('/')
    expect(stripBase('/dalilak/', '/dalilak')).toBe('/')
    expect(stripBase('/dalilak/fr/offers', '/dalilak')).toBe('/fr/offers')
    expect(stripBase('/dalilakx/fr', '/dalilak')).toBe('/dalilakx/fr')
    expect(stripBase('/fr/top', '')).toBe('/fr/top')
  })
  it('public addresses end with a slash only in a folder', () => {
    const site = 'https://falfoul2026.github.io/dalilak'
    expect(siteHref(site, '/', true)).toBe(`${site}/`)
    expect(siteHref(site, '/fr/offers', true)).toBe(`${site}/fr/offers/`)
    expect(siteHref('https://dalilak.be', '/fr/offers', false)).toBe('https://dalilak.be/fr/offers')
  })
  it('sitemap uses the final addresses', () => {
    const xml = buildSitemap('https://falfoul2026.github.io/dalilak', ['baladi'], '2026-12-04', [], true)
    expect(xml).toContain('<loc>https://falfoul2026.github.io/dalilak/</loc>')
    expect(xml).toContain('<loc>https://falfoul2026.github.io/dalilak/fr/</loc>')
    expect(xml).toContain('<loc>https://falfoul2026.github.io/dalilak/l/baladi/</loc>')
    expect(xml).toContain('href="https://falfoul2026.github.io/dalilak/nl/offers/"')
  })
})

describe('contact message email', () => {
  const row = { id: 7, kind: 'add-shop', created_at: '2026-12-04T10:00:00Z', data: { shopName: 'Baladi <b>', name: 'Ali', email: 'ali@x.be', message: 'hi', lang: 'ar' } }
  it('goes to Yousef, reply goes to the visitor, html is escaped', () => {
    const m = renderContactMail(row, 'yousef@x.be', 'https://falfoul2026.github.io/dalilak/admin/messages/')
    expect(m.to).toBe('yousef@x.be')
    expect(m.replyTo).toBe('ali@x.be')
    expect(m.subject).toContain('Baladi <b>')
    expect(m.html).toContain('Baladi &lt;b&gt;')
    expect(m.html).not.toContain('<b>')
    expect(m.text).toContain('Email: ali@x.be')
  })
  it('no reply-to without a valid email', () => {
    const m = renderContactMail({ ...row, data: { name: 'A', phone: '0470', email: 'nope' } }, 'y@x.be', '')
    expect(m.replyTo).toBeUndefined()
  })
})
