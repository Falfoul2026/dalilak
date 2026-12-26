import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bookingQrText, couponQrText, serverVisitCode } from '../src/lib/owner'

// The app was «دليلك» / Dalilak until 26 Dec 2026, then «شو هون» for a day. In Arabic «دليلك» is now only written as part
// of the full name. Dalilak stays only in technical names people never see
// (Play package id, web address, storage keys, repository).
describe('the name is «دليلك شو هون» / Shuhon', () => {
  const locales = readdirSync('src/i18n/locales')
  it.each(locales)('%s', (f) => {
    const s = readFileSync(`src/i18n/locales/${f}`, 'utf8')
    expect(s).not.toMatch(/dalilak|(?<![\u0621-\u064a])ب?دليلك(?! شو هون)|(?<!دليلك )شو هون/i)
    expect(JSON.parse(s).app.name).toBe(f === 'ar.json' ? 'دليلك شو هون' : 'Shuhon')
  })
  it('app, manifest, emails', () => {
    const files = ['src/data/newcomer.ts', 'src/components/Layout.tsx', 'src/pages/admin/AdminPoster.tsx', 'netlify/lib/reminderEmail.ts',
      'scripts/lib/contactMail.ts', 'android/app/src/main/res/values/strings.xml', 'vite.config.ts', 'index.html', 'docs/privacy.html']
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(/Dalilak|دليلك(?! شو هون)|(?<!دليلك )شو هون/)
  })
  it('keeps the Play package id and the saved places', () => {
    expect(readFileSync('android/app/build.gradle', 'utf8')).toContain('applicationId "be.dalilak.app"')
    expect(readFileSync('src/lib/favorites.tsx', 'utf8')).toContain("'dalilak.saved'")
  })
})

describe('visit codes', () => {
  it('new codes carry the new name; the database gets the spelling it knows', () => {
    expect(serverVisitCode(bookingQrText('K7MQ2P'))).toBe('DALILAK-B-K7MQ2P')
    expect(serverVisitCode(couponQrText(12, 'CPN234'))).toBe('DALILAK-12-CPN234')
  })
  it('codes made before the rename, and bare codes, still work', () => {
    expect(serverVisitCode(' dalilak-b-k7mq2p ')).toBe('DALILAK-B-K7MQ2P')
    expect(serverVisitCode('k7mq2p')).toBe('K7MQ2P')
  })
})
