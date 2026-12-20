// The country the visitor lives in (Europe-ready). Kept in this browser only; Belgium by default.
import { useEffect, useState } from 'react'
import { DEFAULT_COUNTRY, isActiveCountry, type CountryCode } from '../data/countries'

const KEY = 'dalilak.country'
const EVENT = 'dalilak-country'

export function currentCountry(): CountryCode {
  if (typeof localStorage === 'undefined') return DEFAULT_COUNTRY
  try {
    const v = localStorage.getItem(KEY)
    return isActiveCountry(v) ? v : DEFAULT_COUNTRY
  } catch { return DEFAULT_COUNTRY }
}

export function setCountry(c: CountryCode) {
  try { localStorage.setItem(KEY, c) } catch { /* storage blocked: stays for this page only */ }
  window.dispatchEvent(new Event(EVENT))
}

/** Starts with the default (same as the pre-rendered HTML) and reads the saved choice after hydration. */
export function useCountry(): CountryCode {
  const [c, setC] = useState<CountryCode>(DEFAULT_COUNTRY)
  useEffect(() => {
    const read = () => setC(currentCountry())
    read()
    window.addEventListener(EVENT, read)
    return () => window.removeEventListener(EVENT, read)
  }, [])
  return c
}
