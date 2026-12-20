// Looks up shop addresses with OpenStreetMap Nominatim (free). Usage policy: at most 1 request per second,
// an identifying User-Agent, results cached (we store them once per address). https://operations.osmfoundation.org/policies/nominatim/
export interface GeoTodo { id: number; address: string; city: string | null; province: string }
export type Fetch = (url: string, init?: { headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

export const USER_AGENT = 'Dalilak/1.0 (community directory; https://falfoul2026.github.io/dalilak/)'

/** The text to search: the address, plus the city when the address does not already name it. */
export function searchText(p: Pick<GeoTodo, 'address' | 'city'>): string {
  const a = p.address.trim()
  const c = p.city?.trim()
  return c && !a.toLowerCase().includes(c.toLowerCase()) ? `${a}, ${c}` : a
}

/** One lookup in Belgium. Returns null when nothing is found. Throws on HTTP errors (the run stops politely). */
export async function geocode(fetchFn: Fetch, text: string): Promise<{ lat: number; lng: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=be&q=${encodeURIComponent(text)}`
  const res = await fetchFn(url, { headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'fr,nl,en' } })
  if (!res.ok) throw new Error(`nominatim HTTP ${res.status}`)
  const rows = (await res.json()) as { lat?: string; lon?: string }[]
  const r = Array.isArray(rows) ? rows[0] : undefined
  const lat = Number(r?.lat)
  const lng = Number(r?.lon)
  return r && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Looks up each place once, 1.1 s apart, and stores the result (found or not). */
export async function runGeocode(
  db: { rpc(fn: string, args?: object): PromiseLike<{ data: unknown; error: { message: string } | null }> },
  fetchFn: Fetch,
  { limit = 200, pauseMs = 1100 } = {},
): Promise<{ checked: number; found: number }> {
  const { data, error } = await db.rpc('geocode_todo', { p_limit: limit })
  if (error) throw new Error(`geocode_todo: ${error.message}`)
  const todo = (data ?? []) as GeoTodo[]
  let found = 0
  for (const [i, p] of todo.entries()) {
    if (i > 0) await sleep(pauseMs)
    let hit = await geocode(fetchFn, searchText(p))
    if (!hit) {
      // House numbers unknown to OpenStreetMap: try the street and city only.
      const street = p.address.replace(/\s*\d+[a-zA-Z]?(\s*[-/]\s*\d+)?\b/g, '').replace(/\s+,/g, ',').trim()
      if (street && street !== p.address.trim()) {
        await sleep(pauseMs)
        hit = await geocode(fetchFn, searchText({ address: street, city: p.city }))
      }
    }
    const saved = await db.rpc('set_listing_geo', { p_id: p.id, p_lat: hit?.lat ?? null, p_lng: hit?.lng ?? null })
    if (saved.error) throw new Error(`set_listing_geo: ${saved.error.message}`)
    if (saved.data === true) found++
  }
  return { checked: todo.length, found }
}
