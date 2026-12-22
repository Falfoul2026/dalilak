// Which of the sections that start empty (housing, jobs, events) have something to show. An empty section says
// «قريباً» on its own page and is not promoted on Home (Yousef, 22 Dec 2026); it comes back by itself with content.
import { useEffect, useState } from 'react'
import { fetchAds, isRental } from './market'
import { fetchPosts } from './posts'
import { isSupabaseConfigured } from './supabase'

export interface Sections { housing: boolean; jobs: boolean; events: boolean }
export const NO_SECTIONS: Sections = { housing: false, jobs: false, events: false }

let cache: Promise<Sections> | null = null
export function fetchSections(): Promise<Sections> {
  const has = (p: Promise<{ length: number }>) => p.then((r) => r.length > 0, () => false)
  cache ??= Promise.all([
    has(fetchAds().then((ads) => ads.filter((a) => isRental(a.category) && a.status === 'active'))),
    has(fetchPosts('job')), has(fetchPosts('event')),
  ]).then(([housing, jobs, events]) => ({ housing, jobs, events }))
  return cache
}

/** Nothing until loaded (same as the pre-rendered HTML). */
export function useSections(): Sections {
  const [s, setS] = useState(NO_SECTIONS)
  useEffect(() => { if (isSupabaseConfigured) void fetchSections().then(setS) }, [])
  return s
}
