// Opening hours set by subscribed shops (migration 0021). Times are Belgian local time.
import type { DayKey, Hours } from './types'

export const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

/** Day and minutes now in Brussels. */
export function brusselsNow(d = new Date()): { day: DayKey; min: number } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const day = get('weekday').slice(0, 3).toLowerCase() as DayKey
  return { day, min: Number(get('hour')) * 60 + Number(get('minute')) }
}

const toMin = (s: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s)
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN
}

export const hasHours = (h: Hours | undefined | null): h is Hours => Boolean(h && Object.keys(h).length > 0)

/** Open now? `null` when the shop gave no hours. A range that ends after midnight ("18:00"–"02:00") counts. */
export function openNow(h: Hours | undefined | null, d = new Date()): boolean | null {
  if (!hasHours(h)) return null
  const { day, min } = brusselsNow(d)
  const prev = DAY_KEYS[(DAY_KEYS.indexOf(day) + 6) % 7]
  const inRange = ([a, b]: [string, string], m: number) => {
    const s = toMin(a), e = toMin(b)
    if (Number.isNaN(s) || Number.isNaN(e)) return false
    return e > s ? m >= s && m < e : m >= s
  }
  if ((h[day] ?? []).some((r) => inRange(r, min))) return true
  // yesterday's range that goes past midnight
  return (h[prev] ?? []).some(([a, b]) => { const s = toMin(a), e = toMin(b); return e <= s && min < e })
}

/** "09:00–18:00, 19:00–23:00" for one day, or '' when closed. */
export const dayText = (h: Hours, d: DayKey) => (h[d] ?? []).map(([a, b]) => `${a}–${b}`).join(' · ')
