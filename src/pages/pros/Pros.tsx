import { useEffect, useState } from 'react'
import { Head } from 'vite-react-ssg'
import { useT } from '../../i18n'
import { TileGrid } from '../../components/Filters'
import { ListingCard } from '../../components/ListingCard'
import { Empty, ErrorBox, Loading } from '../../components/ListState'
import { BannerStrip, useRunningBanners } from '../../components/BannerStrip'
import { useCountry } from '../../lib/country'
import { useHeaderSearch } from '../../lib/headerSearch'
import { searchListings } from '../../lib/listings'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useDebounced } from '../../lib/useFilters'
import type { Listing } from '../../lib/types'

/** Professions in the directory (same slugs as the categories). */
const PROS = [
  { slug: 'doc', icon: '🩺' },
  { slug: 'legal', icon: '⚖️' },
  { slug: 'travel', icon: '💸' },
  { slug: 'shipping', icon: '🚚' },
] as const

/** «مهنيين للجالية العربية»: doctors, lawyers and translators, money transfer and movers. Nobody is presented as an
 *  Arabic speaker unless it was checked (`arabic_verified_on`). */
export function Component() {
  const t = useT()
  const country = useCountry()
  const { q: qInput } = useHeaderSearch()
  const q = useDebounced(qInput)
  const [cat, setCat] = useState<string | null>(null)
  const [items, setItems] = useState<Listing[] | null>(null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const banners = useRunningBanners()

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let alive = true
    setError(false)
    setItems(null)
    const cats = cat ? [cat] : PROS.map((p) => p.slug)
    Promise.all(cats.map((c) => searchListings({ q, category: c, province: null }, 0, 100, country)))
      .then((lists) => {
        if (!alive) return
        // Paid (premium) first – labelled «إعلان · مميّز» – then Google rating; those whose Arabic is checked before the rest.
        const ar = (l: Listing) => (l.arabic_verified_on ? 0 : 1)
        const rows = lists.flat().sort((a, b) =>
          Number(b.premium_active) - Number(a.premium_active) || ar(a) - ar(b) || (b.rating_google ?? 0) - (a.rating_google ?? 0) || a.id - b.id)
        setItems(rows)
      })
      .catch(() => alive && setError(true))
    return () => { alive = false }
  }, [cat, q, country, tick])

  return (
    <section className="stack">
      <Head>
        <title>{`${t('pros.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('pros.intro')} />
      </Head>
      <h1 className="page-title">👨‍⚕️ {t('pros.title')}</h1>
      <p className="muted" style={{ margin: 0 }}>{t('pros.intro')}</p>
      <TileGrid label={t('pros.title')} value={cat} onChange={setCat}
        items={PROS.map((p) => ({ slug: p.slug, icon: p.icon, label: t(`categories.${p.slug}`) }))} />
      <BannerStrip items={banners.slice(0, 1)} house="ad" />
      {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} /> : items === null ? <Loading /> : items.length === 0 ? <Empty text={t('list.empty')} /> : (
        <ul className="listing-list">
          {items.map((l) => <li key={l.id}><ListingCard l={l} featured={l.premium_active} /></li>)}
        </ul>
      )}
    </section>
  )
}

export default Component
