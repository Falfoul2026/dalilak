// Ramadan dates from the Umm al-Qura calendar (built into the browser, no network). The real start in Belgium
// follows the announcement (moon sighting) and can be a day later: the page says so.
import { brusselsDay, prayerTimes, type PrayerCity, type PrayerMethod } from './prayer'

const hijriFmt = typeof Intl !== 'undefined'
  ? new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
  : null

/** Hijri day/month/year of a calendar day (YYYY-MM-DD). */
export function hijri(day: string): { d: number; m: number; y: number } {
  const parts = hijriFmt!.formatToParts(new Date(`${day}T12:00:00Z`))
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? NaN)
  return { d: n('day'), m: n('month'), y: Number(String(parts.find((p) => p.type === 'year')?.value).replace(/\D/g, '')) }
}

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)

/** The current Ramadan, or the next one: first and last day. */
export function ramadanRange(today: string): { start: string; end: string; year: number } {
  let start = today
  if (hijri(today).m === 9) {
    while (hijri(addDays(start, -1)).m === 9) start = addDays(start, -1)
  } else {
    for (let i = 1; i < 400 && hijri(start).m !== 9; i++) start = addDays(today, i)
  }
  let end = start
  while (hijri(addDays(end, 1)).m === 9) end = addDays(end, 1)
  return { start, end, year: hijri(start).y }
}

export interface RamadanDay { day: string; n: number; imsak: Date; fajr: Date; maghrib: Date; isha: Date }

/** Imsakiya: every day of the month, imsak 10 minutes before Fajr. */
export function imsakiya(city: PrayerCity, method: PrayerMethod, start: string, end: string): RamadanDay[] {
  const out: RamadanDay[] = []
  for (let day = start, n = 1; day <= end; day = addDays(day, 1), n++) {
    const t = prayerTimes(city, method, day)
    out.push({ day, n, imsak: new Date(t.fajr.getTime() - 10 * 60000), fajr: t.fajr, maghrib: t.maghrib, isha: t.isha })
  }
  return out
}

export type RamadanState =
  | { phase: 'before'; daysLeft: number; start: string; end: string; year: number }
  | { phase: 'during'; dayN: number; start: string; end: string; year: number; next: { what: 'imsak' | 'iftar'; at: Date } }
  | { phase: 'after' }

/** Where we are: before (with days left), during (day number and the next imsak/iftar), or just after. */
export function ramadanState(city: PrayerCity, method: PrayerMethod, now: Date): RamadanState {
  const today = brusselsDay(now)
  const r = ramadanRange(today)
  if (today < r.start) return { phase: 'before', daysLeft: daysBetween(today, r.start), ...r }
  if (today > r.end) return { phase: 'after' }
  const t = prayerTimes(city, method, today)
  const imsak = new Date(t.fajr.getTime() - 10 * 60000)
  let next: { what: 'imsak' | 'iftar'; at: Date }
  if (now < imsak) next = { what: 'imsak', at: imsak }
  else if (now < t.maghrib) next = { what: 'iftar', at: t.maghrib }
  else {
    const tomorrow = addDays(today, 1)
    next = tomorrow <= r.end ? { what: 'imsak', at: new Date(prayerTimes(city, method, tomorrow).fajr.getTime() - 10 * 60000) } : { what: 'iftar', at: t.maghrib }
  }
  return { phase: 'during', dayN: daysBetween(r.start, today) + 1, ...r, next }
}

/** "2:05" hours:minutes until `at` (never negative). */
export function countdown(now: Date, at: Date): { h: number; m: number } {
  const mins = Math.max(0, Math.ceil((at.getTime() - now.getTime()) / 60000))
  return { h: Math.floor(mins / 60), m: mins % 60 }
}
