// Same codes as the `countries` table (migration 0019). Only active countries can be picked;
// the others are shown as "coming soon". To open a country: add its regions (provinces) and set it active here and in the table.
export const COUNTRIES = [
  { code: 'BE', flag: '🇧🇪', active: true },
  { code: 'NL', flag: '🇳🇱', active: false },
  { code: 'FR', flag: '🇫🇷', active: false },
  { code: 'DE', flag: '🇩🇪', active: false },
  { code: 'LU', flag: '🇱🇺', active: false },
] as const

export type CountryCode = (typeof COUNTRIES)[number]['code']
export const DEFAULT_COUNTRY: CountryCode = 'BE'
export const isActiveCountry = (c: unknown): c is CountryCode => COUNTRIES.some((x) => x.code === c && x.active)
