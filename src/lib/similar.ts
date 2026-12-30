// «أماكن مشابهة» at the end of a shop page (tester feedback, 28 Dec 2026: more choices). By rating only: payment plays no part.
import type { Listing } from './types'

type Place = Pick<Listing, 'id' | 'category' | 'type_label' | 'province' | 'city'>

/** In these categories the kind must be the same: an accountant is no alternative for a lawyer. */
const EXACT = new Set(['doc', 'legal', 'edu'])

/** Up to `max` other places of the same sort in the same region: same kind first, then same town; otherwise the order of `all`. */
export function similarPlaces<T extends Place>(to: Place, all: T[], max = 4): T[] {
  const score = (p: T) => (p.type_label === to.type_label ? 2 : 0) + (p.city === to.city ? 1 : 0)
  return all
    .filter((p) => p.id !== to.id && p.category === to.category && p.province === to.province && (!EXACT.has(to.category) || p.type_label === to.type_label))
    .map((p, i) => ({ p, i, s: score(p) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, max)
    .map((x) => x.p)
}
