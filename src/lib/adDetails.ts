// Structured details of Buy & Sell and housing ads (migration 0026, `ads.details`): the same questions on the sell
// form, in the admin and on the ad page. Labels: `form.d_<key>` in the locale files.
import type { AdCategory } from './market'

export type DetailKey =
  | 'kind' | 'rent' | 'area' | 'lease' | 'equipment' | 'reason' | 'bedrooms' | 'epc' | 'year' | 'km' | 'fuel' | 'gearbox'
  | 'inspection' | 'deposit' | 'available'
export type SellerType = 'owner' | 'broker' | 'shop'
export const SELLER_TYPES: SellerType[] = ['owner', 'broker', 'shop']

const FIELDS: Record<AdCategory, DetailKey[]> = {
  business: ['kind', 'rent', 'area', 'lease', 'equipment', 'reason'],
  real_estate: ['kind', 'area', 'bedrooms', 'epc'],
  cars: ['year', 'km', 'fuel', 'gearbox', 'inspection'],
  room: ['area', 'deposit', 'available', 'epc'],
  flat: ['area', 'bedrooms', 'deposit', 'available', 'epc'],
  furniture: [],
  other: [],
}
/** Digits only on the phone keyboard. */
export const NUMERIC_DETAILS = new Set<DetailKey>(['rent', 'area', 'bedrooms', 'year', 'km', 'deposit'])

export const detailFields = (c: AdCategory): DetailKey[] => FIELDS[c]

/** Same rule as ad_is_valuable() in SQL: photos and a known seller are required before the ad goes live. */
export const isValuable = (c: AdCategory, price: number | null) =>
  FIELDS[c].length > 0 || (price ?? 0) >= 1000

/** The filled-in details of this category, in order. */
export function detailRows(c: AdCategory, details: Record<string, unknown> | null | undefined): [DetailKey, string][] {
  return FIELDS[c].flatMap((k): [DetailKey, string][] => {
    const v = details?.[k]
    return v === undefined || v === null || String(v).trim() === '' ? [] : [[k, String(v).trim()]]
  })
}
