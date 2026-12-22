// Same codes and order as the `countries` table (migrations 0019 and 0027). `active` is only the start value: the admin
// opens a country in /admin/countries and `src/lib/country.ts` reads it, so no new app version is needed.
export const COUNTRIES = [
  { code: 'BE', flag: '🇧🇪', active: true, dial: '32' },
  { code: 'FR', flag: '🇫🇷', active: false, dial: '33' },
  { code: 'DE', flag: '🇩🇪', active: false, dial: '49' },
  { code: 'NL', flag: '🇳🇱', active: false, dial: '31' },
  { code: 'ES', flag: '🇪🇸', active: false, dial: '34' },
  { code: 'IT', flag: '🇮🇹', active: false, dial: '39' },
] as const

export type CountryCode = (typeof COUNTRIES)[number]['code']
export const DEFAULT_COUNTRY: CountryCode = 'BE'
export const isCountry = (c: unknown): c is CountryCode => COUNTRIES.some((x) => x.code === c)
