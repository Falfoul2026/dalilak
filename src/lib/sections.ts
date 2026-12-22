// Which of the sections that start empty (housing, businesses for sale, jobs, events) have something to show in the visitor's country. An empty section says
// «قريباً» on its own page and is not promoted on Home (Yousef, 22 Dec 2026); it comes back by itself with content.
import { useEffect, useState } from 'react'
import { inCountry, useCountry } from './country'
import { fetchAds, isRental } from './market'
import { fetchPosts } from './posts'
import { isSupabaseConfigured } from './supabase'

export interface Sections { housing: boolean; shops: boolean; jobs: boolean; events: boolean }
export const NO_SECTIONS: Sections = { housing: false, shops: false, jobs: false, events: false }

/** The cities where each section has something. */
type SectionCities = Record<keyof Sections, string[]>
let cache: Promise<SectionCities> | null = null
function fetchSections(): Promise<SectionCities> {
  const has = (p: Promise<{ city: string }[]>) => p.then((r) => r.map((x) => x.city), () => [])
  cache ??= Promise.all([
    has(fetchAds().then((ads) => ads.filter((a) => isRental(a.category) && a.status === 'active'))),
    has(fetchAds().then((ads) => ads.filter((a) => a.category === 'business' && a.status === 'active'))),
    has(fetchPosts('job')), has(fetchPosts('event')),
  ]).then(([housing, shops, jobs, events]) => ({ housing, shops, jobs, events }))
  return cache
}

/** Nothing until loaded (same as the pre-rendered HTML). */
export function useSections(): Sections {
  const country = useCountry()
  const [s, setS] = useState<SectionCities | null>(null)
  useEffect(() => { if (isSupabaseConfigured) void fetchSections().then(setS) }, [])
  if (!s) return NO_SECTIONS
  const has = (cities: string[]) => cities.some((c) => inCountry(c, country))
  return { housing: has(s.housing), shops: has(s.shops), jobs: has(s.jobs), events: has(s.events) }
}
