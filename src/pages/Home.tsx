import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { useLoaderData } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { countCities } from '../data/cities'
import { formatNumber } from '../lib/format'
import { CategoryGrid, ProvinceSelect, ResultsBar } from '../components/Filters'
import { FeaturedCarousel } from '../components/FeaturedCarousel'
import { SectionSwitch } from '../components/SectionSwitch'
import { BannerStrip, HouseAd, useRunningBanners } from '../components/BannerStrip'
import { bannerSlots, LIST_AD_EVERY, LIST_AD_SLOTS, TOP_AD_SLOTS } from '../lib/banners'
import { RamadanStrip } from '../components/RamadanStrip'
import { QuickLinks } from '../components/QuickLinks'
import { InviteFriends } from '../components/InviteFriends'
import { BrunoPickBox, BrunoSection, BrunoVideo } from '../components/Bruno'
import { NewcomerCard } from '../components/NewcomerCard'
import { ListingCard } from '../components/ListingCard'
import { NoResults } from '../components/NoResults'
import { ErrorBox, Loading } from '../components/ListState'
import { PAGE_SIZE, countListings, logSearch, searchListings } from '../lib/listings'
import { searchByKind, type KindSearch } from '../lib/placeSearch'
import { useFoundText } from '../lib/foundText'
import { isSupabaseConfigured } from '../lib/supabase'
import { useDebounced, useFilters } from '../lib/useFilters'
import type { Filters, Listing } from '../lib/types'
import { useHeaderSearch } from '../lib/headerSearch'
import { hasBelgianPages, hasSettlingPages, useCountry } from '../lib/country'

/** Build time: the first page of "All shops" goes into the static HTML (crawlable links).
 *  Premium listings are not in it: they are in the «أماكن مميزة» strip above. */
export async function loader() {
  if (!import.meta.env.SSR) return null
  const { allActiveListings } = await import('../lib/ssrData')
  const all = await allActiveListings()
  return {
    items: all.filter((l) => !l.premium_active).slice(0, PAGE_SIZE),
    places: all.length, cities: countCities(all.map((l) => l.city)),
  }
}

type Status = 'idle' | 'loading' | 'error'

const isDefaultFilters = (f: Filters) => !f.q.trim() && !f.category && !f.province && (f.sort ?? 'best') === 'best'

export function Component() {
  const t = useT()
  const lang = useLang()
  const pre = useLoaderData() as { items: Listing[]; places: number; cities: number } | null
  const { filters, update, ready, isDefault } = useFilters()
  const { q: qInput, setQ: setQInput } = useHeaderSearch()
  const q = useDebounced(qInput)
  const [items, setItems] = useState<Listing[]>(pre?.items ?? [])
  const [status, setStatus] = useState<Status>(pre ? 'idle' : 'loading')
  const [more, setMore] = useState((pre?.items.length ?? 0) >= PAGE_SIZE)
  const [count, setCount] = useState<number | null>(pre?.places ?? null)
  const req = useRef(0)
  /** the filters the list on screen belongs to (null: the pre-rendered list) */
  const shownFor = useRef<string | null>(null)
  /** rows received from the server so far (the next page starts here, even if some were hidden) */
  const fetched = useRef(0)
  const country = useCountry()
  const foundText = useFoundText()
  /** the search named a kind of place («محاسب»): the whole result, shown page by page */
  const byKind = useRef<KindSearch | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => { if (ready) setQInput(filters.q) }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && q !== filters.q) update({ q }) }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async (offset: number) => {
    if (!isSupabaseConfigured) return
    const id = ++req.current
    setStatus('loading')
    const key = JSON.stringify([filters, country])
    // Another search: clear the old list at once and say that we are searching, so a filter never looks broken.
    if (offset === 0 && !(shownFor.current === null && isDefaultFilters(filters)) && shownFor.current !== key) { setItems([]); setCount(null); setNotice('') }
    if (offset === 0) shownFor.current = key
    try {
      const kind = offset === 0 ? await searchByKind(filters, country, lang) : byKind.current
      if (id !== req.current) return
      const [rows, total] = kind
        ? [kind.found.places.slice(offset, offset + PAGE_SIZE), offset === 0 ? kind.found.places.length : undefined]
        : await Promise.all([
          searchListings(filters, offset, PAGE_SIZE, country),
          offset === 0 ? countListings(filters, country).catch(() => null) : Promise.resolve(undefined),
        ])
      if (id !== req.current) return
      if (offset === 0) {
        byKind.current = kind
        const { places, missing, where } = kind?.found ?? { places: [], missing: [], where: 'asked' }
        setNotice(kind && places.length > 0 && (missing.length > 0 || where === 'wider') ? foundText(kind.q, kind.found) : '')
      }
      if (total !== undefined) setCount(total ?? (rows.length < PAGE_SIZE ? rows.length : null))
      fetched.current = offset + rows.length
      // Without search/filters the premium listings are shown in the strip above, so they are
      // left out here (no listing twice). With search/filters the strip is hidden and premium
      // listings stay first in the results, labelled "مميّز".
      const shown = isDefaultFilters(filters) ? rows.filter((l) => !l.premium_active) : rows
      setItems((prev) => (offset === 0 ? shown : [...prev, ...shown]))
      setMore(rows.length === PAGE_SIZE)
      setStatus('idle')
      if (offset === 0) logSearch(filters, rows.length)
    } catch {
      if (id === req.current) setStatus('error')
    }
  }, [filters, country, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fresh data from the database once the page is in the browser (and on every filter change).
  useEffect(() => { if (ready) void load(0) }, [ready, load])

  const filtered = !isDefault
  // One sentence on what Dalilak is, Bruno (slim), then small ad places: at the top, between the two category rows,
  // under the shortcuts, before «برونو بيرشّح», under «أماكن مميزة», then after every LIST_AD_EVERY shops in the list.
  // All five top places show «إعلانك هون» while free (decision by Yousef 22 Dec 2026); those after the categories,
  // and the free ones, hide while searching.
  const banners = useRunningBanners()
  const slots = bannerSlots(banners, TOP_AD_SLOTS + LIST_AD_SLOTS)
  const ctaSlot = Math.min(banners.length, TOP_AD_SLOTS) - 1 // «أعلن معنا» under the last top ad shown
  return (
    <>
      {!filters.q.trim() && <div className="home-hero">
        <h1 className="home-hero__value">{t('home.value')}</h1>
        {pre && pre.places > 0 && country === 'BE' && (
          <p className="home-hero__stats">
            <span><b>{formatNumber(pre.places, lang)}</b> {t('home.places')}</span>
            <span><b>{formatNumber(pre.cities, lang)}</b> {t('home.cities')}</span>
          </p>
        )}
      </div>}
      <SectionSwitch active="places" />
      {!filters.q.trim() && <BrunoSection />}
      <BannerStrip items={slots[0]} cta={ctaSlot === 0} house={!filtered} />
      <ProvinceSelect value={filters.province} onChange={(province) => update({ province })} />
      <CategoryGrid value={filters.category} onChange={(category) => update({ category })} to={5} />
      <BannerStrip items={slots[1]} cta={ctaSlot === 1} house={!filtered} />
      <CategoryGrid value={filters.category} onChange={(category) => update({ category })} from={5} />

      {!filtered && <QuickLinks />}
      {!filtered && <BannerStrip items={slots[2]} cta={ctaSlot === 2} house />}
      {!filtered && hasSettlingPages(country, lang) && <NewcomerCard />}
      {!filtered && hasBelgianPages(country) && <RamadanStrip />}
      {!filtered && <BannerStrip items={slots[3]} cta={ctaSlot === 3} house />}
      {!filtered && <BrunoPickBox />}
      {!filtered && <FeaturedCarousel category={null} province={null} />}
      {!filtered && <BannerStrip items={slots[4]} cta={ctaSlot === 4} house />}

      <section aria-labelledby="list-title" className="stack" style={{ marginTop: 16 }}>
        <h2 id="list-title" className="section-title">{filtered ? t('list.results') : t('list.allListings')}</h2>
        <ResultsBar count={count} busy={status === 'loading' && items.length === 0} sort={filters.sort ?? 'best'} onSort={(sort) => update({ sort })} />
        {notice && <p className="muted" role="status">{notice}</p>}
        {status === 'error' && items.length === 0 && <ErrorBox onRetry={() => void load(0)} />}
        {status === 'loading' && items.length === 0 && <Loading />}
        {status === 'idle' && items.length === 0 && <NoResults filters={filters} onChange={(p) => { if (p.q !== undefined) setQInput(p.q); update(p) }} />}
        <ul className="listing-list" aria-busy={status === 'loading'}>
          {items.map((l, i) => {
            const ad = (i + 1) % LIST_AD_EVERY === 0 ? slots[TOP_AD_SLOTS + (i + 1) / LIST_AD_EVERY - 1] : undefined
            return (
              <Fragment key={l.id}>
                {/* Premium listings are placed first because they pay (filtered results), so they carry the paid label. */}
                <li><ListingCard l={l} featured={l.premium_active} /></li>
                {ad && ad.length > 0 && <li className="listing-list__ad"><BannerStrip items={ad} /></li>}
              </Fragment>
            )
          })}
        </ul>
        {more && items.length > 0 && (
          <button type="button" className="btn btn--block" disabled={status === 'loading'} onClick={() => void load(fetched.current)}>
            {status === 'loading' ? t('list.loading') : t('list.loadMore')}
          </button>
        )}
      </section>
      {!filtered && <BrunoVideo />}
      {!filtered && <HouseAd add />}
      {!filtered && <div style={{ marginTop: 20 }}><InviteFriends /></div>}
    </>
  )
}

export default Component
