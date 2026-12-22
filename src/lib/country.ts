// The country the visitor lives in. Kept in this browser only; Belgium by default. Which countries are open comes from
// the database (`countries.is_active`), so a country opens in the installed app too, without an update.
import { useEffect, useState } from 'react'
import { COUNTRIES, DEFAULT_COUNTRY, isCountry, type CountryCode } from '../data/countries'
import type { Lang } from '../i18n/langs'
import { provinceOfCity } from '../data/cities'
import { countryOfRegion } from '../data/provinces'
import { supabase } from './supabase'

const KEY = 'dalilak.country'
const OPEN_KEY = 'dalilak.countries'
const EVENT = 'dalilak-country'
const START: CountryCode[] = COUNTRIES.filter((c) => c.active).map((c) => c.code)

/** Known countries only, and Belgium always. */
const cleanOpen = (codes: unknown): CountryCode[] =>
  COUNTRIES.map((c) => c.code).filter((c) => c === DEFAULT_COUNTRY || (Array.isArray(codes) && codes.includes(c)))

/** The open countries as last read from the database. */
export function openCountries(): CountryCode[] {
  if (typeof localStorage === 'undefined') return START
  try {
    const v = localStorage.getItem(OPEN_KEY)
    return v ? cleanOpen(JSON.parse(v)) : START
  } catch { return START }
}

let loading: Promise<void> | null = null
/** Reads the open countries once per visit (`again`: after the admin changed one). Keeps the last known ones when it fails. */
export function loadOpenCountries(again = false): Promise<void> {
  if (!supabase) return Promise.resolve()
  if (again) loading = null
  loading ??= (async () => {
    const { data, error } = await supabase!.from('countries').select('code').eq('is_active', true)
    if (error || !data) return
    const next = JSON.stringify(cleanOpen(data.map((r) => r.code)))
    if (next === JSON.stringify(openCountries())) return
    localStorage.setItem(OPEN_KEY, next)
    window.dispatchEvent(new Event(EVENT))
  })().catch(() => undefined)
  return loading
}

export function currentCountry(): CountryCode {
  if (typeof localStorage === 'undefined') return DEFAULT_COUNTRY
  try {
    const v = localStorage.getItem(KEY)
    return isCountry(v) && openCountries().includes(v) ? v : DEFAULT_COUNTRY
  } catch { return DEFAULT_COUNTRY }
}

export function setCountry(c: CountryCode) {
  try { localStorage.setItem(KEY, c) } catch { /* storage blocked: Belgium */ }
  window.dispatchEvent(new Event(EVENT))
}

/** Starts with `first` (same as the pre-rendered HTML), then follows the saved value after hydration. */
function useStored<T>(first: T, read: () => T): T {
  const [v, setV] = useState<T>(first)
  useEffect(() => {
    const update = () => setV(read())
    update()
    window.addEventListener(EVENT, update)
    return () => window.removeEventListener(EVENT, update)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return v
}

export const useCountry = () => useStored(DEFAULT_COUNTRY, currentCountry)

export function useOpenCountries(): CountryCode[] {
  useEffect(() => { void loadOpenCountries() }, [])
  return useStored(START, openCountries)
}

/** Is this place (a city as written in an ad, job or event) in the country? Unknown places show everywhere, so nothing gets lost. */
export const inCountry = (city: string | null, country: CountryCode): boolean => {
  const c = countryOfRegion(provinceOfCity(city))
  return !c || c === country
}

/** Paperwork guide, important numbers, newcomer steps and the Ramadan timetable are written for Belgium only. */
export const hasBelgianPages = (country: CountryCode) => country === 'BE'

/** «وصلت جديد؟» and the paperwork guide are offered in the Arabic interface only (Yousef, 22 Dec 2026). Old links keep working. */
export const hasSettlingPages = (country: CountryCode, lang: Lang) => hasBelgianPages(country) && lang === 'ar'

/** The country of an international number («+33…»), null for a local one. */
export const countryOfPhone = (phone: string | null): CountryCode | null =>
  COUNTRIES.find((c) => phone?.replace(/\s/g, '').startsWith(`+${c.dial}`))?.code ?? null

/** A local phone number of a shop abroad with its country code («06 12 34 56 78» in France -> «+33612345678»), so call and
 *  WhatsApp links work from every country. Belgian and international numbers stay as written. */
export function intlPhone(phone: string, country: CountryCode | null): string {
  const raw = phone.trim()
  const dial = COUNTRIES.find((c) => c.code === country)?.dial
  if (!raw || !dial || country === 'BE') return raw
  const digits = raw.replace(/\(0\)/g, '').replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) return digits
  if (digits.startsWith('00')) return `+${digits.slice(2)}`
  // Italy keeps the 0 of fixed lines; Spain has none.
  return `+${dial}${country === 'IT' ? digits : digits.replace(/^0/, '')}`
}
