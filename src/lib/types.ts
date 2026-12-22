export interface Listing {
  id: number
  slug: string
  name: string
  category: string
  type_label: string | null
  province: string
  city: string | null
  address: string | null
  phone: string | null
  website: string | null
  rating_google: number | null
  reviews_google: number
  lat: number | null
  lng: number | null
  languages: string[]
  language_verified: boolean
  status: 'active' | 'pending' | 'hidden'
  is_premium: boolean
  premium_until: string | null
  is_verified: boolean
  logo_path: string | null
  description: Record<string, string>
  offer_text: Record<string, string>
  owner_id: string | null
  source: 'google_maps' | 'owner' | 'admin'
  app_rating_avg: number | null
  app_reviews_count: number
  /** computed column: premium and not expired */
  premium_active: boolean
  /** migration 0021 (set by the shop in its dashboard): weekly opening hours, e.g. { mon: [["09:00","18:00"]] } */
  hours?: Hours
  temp_closed?: boolean
  booking_mode?: 'off' | 'table' | 'appointment'
  /** migration 0026: the day Yousef checked himself that Arabic is spoken there (null = not checked) */
  arabic_verified_on?: string | null
  /** migration 0026: the day the public details last changed */
  info_updated_on?: string
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
/** Missing day = closed that day; an empty object = hours not given. */
export type Hours = Partial<Record<DayKey, [string, string][]>>

export interface Review {
  id: number
  stars: number
  text: string | null
  author: string
  owner_reply: string | null
  owner_replied_at: string | null
  created_at: string
  is_mine: boolean
}

export interface Photo {
  id: number
  kind: 'logo' | 'gallery'
  storage_path: string
  sort_order: number
}

export interface Filters {
  q: string
  category: string | null
  province: string | null
  sort?: SortKey
}

/** 'best': paid places first (labelled), then text match and rating. The other orders ignore payment. */
export type SortKey = 'best' | 'rating' | 'reviews' | 'name'
