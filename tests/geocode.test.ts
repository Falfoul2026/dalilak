import { describe, expect, it } from 'vitest'
import { geocode, runGeocode, searchText, type Fetch } from '../scripts/lib/geocode'

const reply = (rows: unknown, ok = true): ReturnType<Fetch> => Promise.resolve({ ok, status: ok ? 200 : 429, json: async () => rows })

describe('geocode', () => {
  it('adds the city only when missing', () => {
    expect(searchText({ address: 'Rue de la Violette 32, 1000 Bruxelles', city: 'Bruxelles' })).toBe('Rue de la Violette 32, 1000 Bruxelles')
    expect(searchText({ address: 'Rue Neuve 1', city: 'Bruxelles' })).toBe('Rue Neuve 1, Bruxelles')
  })
  it('reads Nominatim results and sends a User-Agent', async () => {
    let seen: { url: string; ua?: string } | null = null
    const f: Fetch = (url, init) => { seen = { url, ua: init?.headers?.['User-Agent'] }; return reply([{ lat: '50.84', lon: '4.35' }]) }
    expect(await geocode(f, 'Rue Neuve 1, Bruxelles')).toEqual({ lat: 50.84, lng: 4.35 })
    expect(seen!.url).toContain('countrycodes=be')
    expect(seen!.ua).toMatch(/Dalilak/)
    expect(await geocode(() => reply([]), 'x')).toBeNull()
    await expect(geocode(() => reply([], false), 'x')).rejects.toThrow('429')
  })
  it('stores every place once and retries without the house number', async () => {
    const calls: [string, object | undefined][] = []
    const db = {
      rpc: (fn: string, args?: object) => {
        calls.push([fn, args])
        if (fn === 'geocode_todo') return Promise.resolve({ data: [{ id: 1, address: 'Rue X 12', city: 'Gent', province: 'p' }, { id: 2, address: 'Nowhere', city: null, province: 'p' }], error: null })
        const a = args as { p_lat: number | null }
        return Promise.resolve({ data: a.p_lat !== null, error: null })
      },
    }
    const queries: string[] = []
    const f: Fetch = (url) => {
      const q = decodeURIComponent(url.split('q=')[1])
      queries.push(q)
      return reply(q === 'Rue X, Gent' ? [{ lat: '51.05', lon: '3.72' }] : [])
    }
    expect(await runGeocode(db, f, { pauseMs: 0 })).toEqual({ checked: 2, found: 1 })
    expect(queries).toEqual(['Rue X 12, Gent', 'Rue X, Gent', 'Nowhere'])
    expect(calls.filter((c) => c[0] === 'set_listing_geo').map((c) => c[1])).toEqual([
      { p_id: 1, p_lat: 51.05, p_lng: 3.72 }, { p_id: 2, p_lat: null, p_lng: null },
    ])
  })
})
