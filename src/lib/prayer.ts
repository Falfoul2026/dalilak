// Prayer times, calculated on the device (adhan, MIT): no network, nothing sent anywhere, free.
// Times are shown in Brussels time. Mosques may publish slightly different times; the page says so.
import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, PrayerTimes } from 'adhan'

export interface PrayerCity { slug: string; lat: number; lng: number }

/** Belgian cities with an Arabic-speaking community (city centre coordinates). */
export const PRAYER_CITIES: PrayerCity[] = [
  { slug: 'brussels', lat: 50.8467, lng: 4.3525 },
  { slug: 'antwerp', lat: 51.2194, lng: 4.4025 },
  { slug: 'ghent', lat: 51.0543, lng: 3.7174 },
  { slug: 'liege', lat: 50.6326, lng: 5.5797 },
  { slug: 'charleroi', lat: 50.4108, lng: 4.4446 },
  { slug: 'leuven', lat: 50.8798, lng: 4.7005 },
  { slug: 'mechelen', lat: 51.0259, lng: 4.4776 },
  { slug: 'namur', lat: 50.4674, lng: 4.8720 },
  { slug: 'mons', lat: 50.4542, lng: 3.9567 },
  { slug: 'bruges', lat: 51.2093, lng: 3.2247 },
  { slug: 'verviers', lat: 50.5891, lng: 5.8624 },
  { slug: 'hasselt', lat: 50.9307, lng: 5.3325 },
  { slug: 'genk', lat: 50.9650, lng: 5.5008 },
  { slug: 'ostend', lat: 51.2154, lng: 2.9287 },
  { slug: 'kortrijk', lat: 50.8279, lng: 3.2650 },
  { slug: 'arlon', lat: 49.6833, lng: 5.8167 },
]

export const PRAYER_METHODS = ['mwl', 'uoif', 'morocco', 'egypt', 'turkey', 'ummalqura'] as const
export type PrayerMethod = (typeof PRAYER_METHODS)[number]

export const PRAYER_NAMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type PrayerName = (typeof PRAYER_NAMES)[number]

function params(method: PrayerMethod, c: Coordinates): CalculationParameters {
  let p: CalculationParameters
  switch (method) {
    case 'uoif': p = CalculationMethod.Other(); p.fajrAngle = 12; p.ishaAngle = 12; break
    case 'morocco': p = CalculationMethod.Other(); p.fajrAngle = 19; p.ishaAngle = 17; break
    case 'egypt': p = CalculationMethod.Egyptian(); break
    case 'turkey': p = CalculationMethod.Turkey(); break
    case 'ummalqura': p = CalculationMethod.UmmAlQura(); break
    default: p = CalculationMethod.MuslimWorldLeague()
  }
  // Belgium is above 49°N: in summer the sun never goes 17-18° below the horizon, so a high-latitude rule is needed.
  p.highLatitudeRule = HighLatitudeRule.recommended(c)
  return p
}

/** The calendar day (YYYY-MM-DD) of `now` in Brussels. */
export const brusselsDay = (now: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(now)

/** Prayer times of one Brussels calendar day. */
export function prayerTimes(city: PrayerCity, method: PrayerMethod, day: string): Record<PrayerName, Date> {
  const c = new Coordinates(city.lat, city.lng)
  const [y, m, d] = day.split('-').map(Number)
  // adhan reads the year/month/day of the Date in the local zone of the device; noon UTC keeps it on `day` everywhere
  // between UTC-11 and UTC+11, and the result is absolute instants, shown later in Brussels time.
  const date = new Date(y, m - 1, d, 12)
  const t = new PrayerTimes(c, date, params(method, c))
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha }
}

const nextDay = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)

/** The next prayer (sunrise is not a prayer) after `now`: today's, or tomorrow's Fajr after Isha. */
export function nextPrayer(city: PrayerCity, method: PrayerMethod, now = new Date()): { name: Exclude<PrayerName, 'sunrise'>; at: Date; tomorrow: boolean } {
  const day = brusselsDay(now)
  const today = prayerTimes(city, method, day)
  for (const name of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
    if (today[name] > now) return { name, at: today[name], tomorrow: false }
  }
  return { name: 'fajr', at: prayerTimes(city, method, nextDay(day)).fajr, tomorrow: true }
}

/** "13:05" in Brussels time (Latin digits, 24 h, same for every language). */
export const formatPrayerTime = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)

// Choice of city and method, kept on the device.
const KEY = 'dalilak.prayer'
export interface PrayerPrefs { city: string; method: PrayerMethod }
export const DEFAULT_PRAYER: PrayerPrefs = { city: 'brussels', method: 'mwl' }

export function getPrayerPrefs(): PrayerPrefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<PrayerPrefs> | null
    return {
      city: PRAYER_CITIES.some((c) => c.slug === v?.city) ? v!.city! : DEFAULT_PRAYER.city,
      method: PRAYER_METHODS.includes(v?.method as PrayerMethod) ? (v!.method as PrayerMethod) : DEFAULT_PRAYER.method,
    }
  } catch {
    return DEFAULT_PRAYER
  }
}
export function savePrayerPrefs(p: PrayerPrefs) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* storage blocked */ }
}
export const cityBySlug = (slug: string) => PRAYER_CITIES.find((c) => c.slug === slug) ?? PRAYER_CITIES[0]
