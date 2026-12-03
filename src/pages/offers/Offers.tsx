import { useEffect, useMemo, useState } from 'react'
import { Head } from 'vite-react-ssg'
import { useT } from '../../i18n'
import { CategoryChips, ProvinceSelect } from '../../components/Filters'
import { Empty, ErrorBox, Loading } from '../../components/ListState'
import { OfferCard } from '../../components/OfferCard'
import { SectionSwitch } from '../../components/SectionSwitch'
import { fetchRunningOffers, type Offer } from '../../lib/offers'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useFilters } from '../../lib/useFilters'

/** «عروض وخصومات»: running offers, ending soonest first, with the same category and region filters as the main list.
 *  Loaded in the browser (never pre-rendered), so an expired offer can't stay on a static page. */
export function Component() {
  const t = useT()
  const { filters, update } = useFilters()
  const [offers, setOffers] = useState<Offer[] | null>(isSupabaseConfigured ? null : [])
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    setError(false)
    fetchRunningOffers().then(setOffers).catch(() => setError(true))
  }, [tick])

  const shown = useMemo(() => (offers ?? []).filter((o) =>
    (!filters.category || o.listing?.category === filters.category) &&
    (!filters.province || o.listing?.province === filters.province)), [offers, filters.category, filters.province])
  const filtered = Boolean(filters.category || filters.province)

  return (
    <>
      <Head>
        <title>{`${t('offers.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('offers.desc')} />
      </Head>
      <SectionSwitch active="offers" />
      <p className="muted" style={{ margin: '4px 0 0' }}>{t('offers.desc')}</p>

      <div style={{ marginTop: 12 }}>
        <CategoryChips value={filters.category} onChange={(category) => update({ category })} />
        <ProvinceSelect id="oprovince" value={filters.province} onChange={(province) => update({ province })} />
      </div>

      <section className="stack" style={{ marginTop: 16 }} aria-label={t('offers.title')}>
        {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} />
          : offers === null ? <Loading />
          : shown.length === 0 ? <Empty text={t(filtered && offers.length ? 'offers.emptyFiltered' : 'offers.empty')} />
          : <ul className="offer-list">{shown.map((o) => <li key={o.id}><OfferCard o={o} /></li>)}</ul>}
      </section>
    </>
  )
}

export default Component
