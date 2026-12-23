import { useEffect, useMemo, useState } from 'react'
import { Link, useLoaderData } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { AdCard } from '../../components/AdCard'
import { ShopSalePackage } from '../../components/ShopSalePackage'
import { ProvinceSelect, TileGrid } from '../../components/Filters'
import { ComingSoon, Empty, ErrorBox, Loading } from '../../components/ListState'
import { SectionSwitch } from '../../components/SectionSwitch'
import { cityLabel, inRegion, unknownCities } from '../../data/cities'
import { inCountry, useCountry } from '../../lib/country'
import { formatNumber, normalizeForSearch } from '../../lib/format'
import { trText } from '../../lib/i18nText'
import { HOUSING_CATEGORIES, MARKET_CATEGORIES, SHOP_SALE_CATEGORIES, fetchAds, type Ad, type AdCategory } from '../../lib/market'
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

/** «محلات للتسليم»: businesses for sale (category `business`), same ads and same contact rules. */
export function ShopsForSale() {
  return <Board section="shopSale" />
}

const SECTIONS = {
  market: { cats: MARKET_CATEGORIES, icon: '🛒', sell: '/market/sell' },
  housing: { cats: HOUSING_CATEGORIES, icon: '🏠', sell: '/market/sell' },
  shopSale: { cats: SHOP_SALE_CATEGORIES, icon: '🏪', sell: '/shops-for-sale/sell' },
} as const

function Board({ section }: { section: keyof typeof SECTIONS }) {
  const t = useT()
  const lang = useLang()
  const pre = useLoaderData() as { ads: Ad[] } | null
  const [ads, setAds] = useState<Ad[] | null>(pre?.ads ?? null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const { q } = useHeaderSearch()
  const country = useCountry()
  const [category, setCategory] = useState<AdCategory | null>(null)
  const [city, setCity] = useState<string | null>(null)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    setError(false)
    fetchAds().then(setAds).catch(() => setError(true))
  }, [tick])

  const { cats, icon, sell } = SECTIONS[section]
  const k = section
  const inSection = useMemo(() => (ads ?? []).filter((a) => cats.some((c) => c.slug === a.category) && inCountry(a.city, country)), [ads, cats, country])
  const extra = useMemo(() => unknownCities(inSection.map((a) => a.city)), [inSection])
  const shown = useMemo(() => {
    const nq = normalizeForSearch(q)
    return inSection.filter((a) =>
      (!category || a.category === category) &&
      inRegion(a.city, city) &&
      (!nq || normalizeForSearch(`${a.title} ${a.description} ${trText(a.i18n, 'title', '', lang)} ${trText(a.i18n, 'description', '', lang)} ${a.city} ${cityLabel(a.city, lang)}`).includes(nq)))
  }, [inSection, q, category, city, lang])

  return (
    <>
      <Head>
        <title>{`${t(`${k}.title`)} | ${t('app.name')}`}</title>
        <meta name="description" content={t(`${k}.desc`)} />
      </Head>
      {section === 'market' ? <SectionSwitch active="market" /> : <h1 className="page-title">{icon} {t(`${k}.title`)}</h1>}
      <p className="muted" style={{ margin: '4px 0 0' }}>{t(`${k}.desc`)}</p>
      <Link className="btn btn--whatsapp btn--block" style={{ marginTop: 12 }} to={localePath(lang, sell)}>+ {t(`${k}.sell`)}</Link>

      {section === 'market' && (
        <Link className="btn btn--ghost btn--block" style={{ marginTop: 8 }} to={localePath(lang, '/shops-for-sale')}>🏪 {t('shopSale.title')}</Link>
      )}

      {cats.length > 1 && <TileGrid label={t('admin.adCategory')} value={category} onChange={setCategory}
        items={cats.map((c) => ({ slug: c.slug, icon: c.icon, label: t(`adCategories.${c.slug}`) }))} />}
      <div className="stack" style={{ marginTop: 12 }}><ProvinceSelect id="mcity" value={city} onChange={setCity} extra={extra} /></div>

      <section className="stack" style={{ marginTop: 16 }} aria-label={t(`${k}.title`)}>
        {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} /> : ads === null ? <Loading /> 
          : section !== 'market' && inSection.length === 0 ? <ComingSoon text={t(`${k}.soon`)} />
          : shown.length === 0 ? <Empty text={t(`${k}.empty`)} /> : (
          <>
            <p className="results-bar__count" role="status" style={{ margin: 0 }}>{t('market.count', { n: formatNumber(shown.length, lang) })}</p>
            <ul className="ad-list">{shown.map((a) => <li key={a.id}><AdCard ad={a} /></li>)}</ul>
          </>
        )}
      </section>
      {section === 'shopSale' && <ShopSalePackage />}
    </>
  )
}

export default Component
