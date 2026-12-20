import { useEffect, useMemo, useState } from 'react'
import { Link, useLoaderData } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { AdCard } from '../../components/AdCard'
import { TileGrid } from '../../components/Filters'
import { Empty, ErrorBox, Loading } from '../../components/ListState'
import { SectionSwitch } from '../../components/SectionSwitch'
import { normalizeForSearch } from '../../lib/format'
import { HOUSING_CATEGORIES, MARKET_CATEGORIES, fetchAds, type Ad, type AdCategory } from '../../lib/market'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useHeaderSearch } from '../../lib/headerSearch'

export async function loader() {
  if (!import.meta.env.SSR) return null
  const { allVisibleAds } = await import('../../lib/ssrData')
  return { ads: await allVisibleAds() }
}

/** "بيع وشراء": list of ads with category, city and text filters (all in the browser: few hundred ads at most). */
export function Component() {
  return <Board section="market" />
}

/** «سكن»: rooms and flats for rent, same ads and same contact rules as Buy & Sell. */
export function Housing() {
  return <Board section="housing" />
}

function Board({ section }: { section: 'market' | 'housing' }) {
  const t = useT()
  const lang = useLang()
  const pre = useLoaderData() as { ads: Ad[] } | null
  const [ads, setAds] = useState<Ad[] | null>(pre?.ads ?? null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const { q } = useHeaderSearch()
  const [category, setCategory] = useState<AdCategory | null>(null)
  const [city, setCity] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    setError(false)
    fetchAds().then(setAds).catch(() => setError(true))
  }, [tick])

  const cats = section === 'housing' ? HOUSING_CATEGORIES : MARKET_CATEGORIES
  const k = section === 'housing' ? 'housing' : 'market'
  const inSection = useMemo(() => (ads ?? []).filter((a) => cats.some((c) => c.slug === a.category)), [ads, cats])
  const cities = useMemo(() => [...new Set(inSection.map((a) => a.city.trim()))].sort((a, b) => a.localeCompare(b)), [inSection])
  const shown = useMemo(() => {
    const nq = normalizeForSearch(q)
    return inSection.filter((a) =>
      (!category || a.category === category) &&
      (!city || a.city.trim() === city) &&
      (!nq || normalizeForSearch(`${a.title} ${a.description} ${a.city}`).includes(nq)))
  }, [inSection, q, category, city])

  return (
    <>
      <Head>
        <title>{`${t(`${k}.title`)} | ${t('app.name')}`}</title>
        <meta name="description" content={t(`${k}.desc`)} />
      </Head>
      {section === 'market' ? <SectionSwitch active="market" /> : <h1 className="page-title">🏠 {t('housing.title')}</h1>}
      <p className="muted" style={{ margin: '4px 0 0' }}>{t(`${k}.desc`)}</p>
      <Link className="btn btn--whatsapp btn--block" style={{ marginTop: 12 }} to={localePath(lang, '/market/sell')}>+ {t(`${k}.sell`)}</Link>

      <TileGrid label={t('admin.adCategory')} value={category} onChange={setCategory}
        items={cats.map((c) => ({ slug: c.slug, icon: c.icon, label: t(`adCategories.${c.slug}`) }))} />
      <label className="visually-hidden" htmlFor="mcity">{t('market.allCities')}</label>
      <select id="mcity" className="select" value={city} onChange={(e) => setCity(e.target.value)}>
        <option value="">{t('market.allCities')}</option>
        {cities.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>

      <section className="stack" style={{ marginTop: 16 }} aria-label={t(`${k}.title`)}>
        {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} /> : ads === null ? <Loading /> : shown.length === 0 ? <Empty text={t(`${k}.empty`)} /> : (
          <ul className="ad-list">{shown.map((a) => <li key={a.id}><AdCard ad={a} /></li>)}</ul>
        )}
      </section>
    </>
  )
}

export default Component
