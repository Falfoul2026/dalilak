// «الأقرب لي»: the visitor's position is read in the browser and used only there to sort places by distance.
// It is never sent to the server or stored.
import { supabase } from './supabase'
import { LISTING_COLUMNS } from './listings'
import type { Listing } from './types'

export interface Point { lat: number; lng: number }

/** Great-circle distance in km. */
export function distanceKm(a: Point, b: Point): number {
  const r = (x: number) => (x * Math.PI) / 180
  const dLat = r(b.lat - a.lat)
  const dLng = r(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export type Near = Listing & { km: number }

/** Places with coordinates, closest first (no paid boost: the order is distance only). */
export function sortByDistance(rows: Listing[], from: Point): Near[] {
  return rows
    .filter((l) => l.lat != null && l.lng != null)
    .map((l) => ({ ...l, km: distanceKm(from, { lat: l.lat!, lng: l.lng! }) }))
    .sort((a, b) => a.km - b.km || a.id - b.id)
}

/** Matches the search box loosely (name or type, any case, Arabic or Latin). */
export function matchesQuery(l: Listing, q: string): boolean {
  const s = q.trim().toLowerCase()
  if (!s) return true
  return [l.name, l.type_label ?? '', l.city ?? '', l.address ?? ''].some((v) => v.toLowerCase().includes(s))
}

let cache: Promise<Listing[]> | null = null

/** All active places that have coordinates (a few hundred rows, loaded once per visit). */
export function placesWithCoords(): Promise<Listing[]> {
  if (!supabase) return Promise.resolve([])
  cache ??= (async () => {
    const out: Listing[] = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase!.from('listings').select(LISTING_COLUMNS)
        .eq('status', 'active').not('lat', 'is', null).not('lng', 'is', null).order('id').range(from, from + 999)
      if (error) throw error
      out.push(...(data as unknown as Listing[]))
      if (!data || data.length < 1000) return out
    }
  })().catch((e) => { cache = null; throw e })
  return cache
}

/** One position reading (approximate is enough). Rejects when location is off or refused. */
export function currentPosition(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { reject(new Error('no_geolocation')); return }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => reject(e),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60000 },
    )
  })
}

/** "850 m" under 1 km, "3.4 km" under 10 km, then whole km. */
export function distanceParts(km: number): { unit: 'm' | 'km'; d: string } {
  if (km < 1) return { unit: 'm', d: String(Math.max(50, Math.round((km * 1000) / 50) * 50)) }
  return { unit: 'km', d: km < 10 ? km.toFixed(1) : String(Math.round(km)) }
}
