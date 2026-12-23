import { useEffect, useState } from 'react'
import { Link, useLoaderData, useParams } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { localePath, siteHref } from '../../i18n/langs'
import { Loading } from '../../components/ListState'
import { ContactForm } from '../../components/ContactForm'
import { TranslateLink } from '../../components/TranslateLink'
import { cityLabel } from '../../data/cities'
import { detailRows } from '../../lib/adDetails'
import { backArrow, formatDate } from '../../lib/format'
import { trText } from '../../lib/i18nText'
import { AD_CATEGORIES, adPhotoUrl, adPhotos, formatPrice, isRental, getAdBySlug, type Ad, type AdPhoto } from '../../lib/market'
import { isSupabaseConfigured } from '../../lib/supabase'

export async function loader({ params }: { params: { slug?: string } }) {
  if (!import.meta.env.SSR) return null
  const { allVisibleAds } = await import('../../lib/ssrData')
  return (await allVisibleAds()).find((a) => a.slug === params.slug) ?? null
}

export async function getStaticPaths() {
  const { allVisibleAds } = await import('../../lib/ssrData')
  return (await allVisibleAds()).map((a) => `market/${a.slug}`)
}

export function Component() {
  const t = useT()
  const lang = useLang()
  const { slug = '' } = useParams()
  const pre = useLoaderData() as Ad | null
  const [ad, setAd] = useState<Ad | null>(pre)
  const [missing, setMissing] = useState(false)
  const [photos, setPhotos] = useState<AdPhoto[]>([])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let alive = true
    getAdBySlug(slug).then((a) => { if (!alive) return; setAd(a); setMissing(!a) }).catch(() => undefined)
    return () => { alive = false }
  }, [slug])
  useEffect(() => {
    if (ad) adPhotos(ad.id).then(setPhotos).catch(() => setPhotos([]))
  }, [ad?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const business = ad?.category === 'business'
  const back = <Link to={localePath(lang, business ? '/shops-for-sale' : '/market')}>{backArrow(lang)} {t(business ? 'shopSale.back' : 'market.back')}</Link>
  if (!ad) return missing ? <section className="stack">{back}<p className="muted">{t('market.notFound')}</p></section> : <Loading />

  const siteUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '')
  const pageUrl = siteUrl ? siteHref(siteUrl, localePath(lang, `/market/${ad.slug}`)) : null
  const price = formatPrice(ad.price_eur, lang)?.concat(isRental(ad.category) ? ` ${t('housing.perMonth')}` : '') ?? null
  const city = cityLabel(ad.city, lang)
  const details = detailRows(ad.category, ad.details)
  const title = trText(ad.i18n, 'title', ad.title, lang)
  const description = trText(ad.i18n, 'description', ad.description, lang)
  const sold = ad.status === 'sold'
  const icon = AD_CATEGORIES.find((c) => c.slug === ad.category)?.icon ?? '📦'
  const shownPhotos = photos.length ? photos : ad.cover_path ? [{ id: 0, storage_path: ad.cover_path, sort_order: 0 }] : []

  return (
    <article className="listing">
      <Head>
        <title>{`${title}${price ? ` – ${price}` : ''} | ${t('app.name')}`}</title>
        <meta name="description" content={`${t(`adCategories.${ad.category}`)} · ${city}${price ? ` · ${price}` : ''}. ${description.slice(0, 140)}`} />
        <meta property="og:title" content={`${title}${price ? ` – ${price}` : ''}`} />
        <meta property="og:description" content={`${t(`adCategories.${ad.category}`)} · ${city}`} />
        {ad.cover_path && <meta property="og:image" content={adPhotoUrl(ad.cover_path)} />}
        {pageUrl && <meta property="og:url" content={pageUrl} />}
      </Head>
      {back}
      {shownPhotos.length > 0
        ? <div className="gallery gallery--ad">{shownPhotos.map((p) => <img key={p.id} src={adPhotoUrl(p.storage_path)} alt="" loading="lazy" />)}</div>
        : <div className="ad-noimg" aria-hidden>{icon}</div>}
      <header>
        <h1 className="listing__name" dir="auto">{title}</h1>
        <p className="ad-price">{price ?? t('market.priceOnRequest')} {sold && <span className="badge badge--sold">{t('market.sold')}</span>}</p>
        <p className="listing__kind">{city} · {t(`adCategories.${ad.category}`)} · {t('market.adNumber', { id: ad.id })}</p>
      </header>
      {sold && <div className="card">{t('market.soldNote')}</div>}
      {(details.length > 0 || ad.seller_type) && (
        <section className="card" aria-label={t('market.details')}>
          <h2 className="section-title">{t('market.details')}</h2>
          <dl className="details" style={{ margin: 0 }}>
            {details.map(([k, v]) => <div key={k} className="details__row"><dt>{t(`form.d_${k}`)}</dt><dd dir="auto">{trText(ad.i18n, `d_${k}`, v, lang)}</dd></div>)}
            {ad.seller_type && <div className="details__row"><dt>{t('market.seller')}</dt><dd>{t(`market.seller_${ad.seller_type}`)}<br /><small className="muted">✓ {t('market.sellerNote')}</small></dd></div>}
          </dl>
        </section>
      )}
      {description && <section className="card"><p dir="auto" style={{ margin: 0, whiteSpace: 'pre-line' }}>{description}</p></section>}
      <TranslateLink text={`${title}\n${description}`.trim()} />
      {!sold && (
        <>
          <aside className="card safety">
            <h2 className="section-title">⚠️ {t('market.safeTitle')}</h2>
            <ul>{[1, 2, 3, 4].map((i) => <li key={i}>{t(`market.safe${i}`)}</li>)}</ul>
            <Link to={`${localePath(lang, '/report')}?shop=${encodeURIComponent(`#${ad.id} ${ad.title}`)}&url=${encodeURIComponent(pageUrl ?? '')}`}>{t('listing.report')}</Link>
          </aside>
          <h2 className="section-title">{t('market.contact')}</h2>
          <ContactForm kind="ad-interest" hidden={{ ad: `#${ad.id} ${ad.title}`, ...(pageUrl ? { adUrl: pageUrl } : {}) }} />
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>{t(business ? 'shopSale.noBroker' : 'market.middleman')}</p>
        </>
      )}
      <p className="muted" style={{ fontSize: 13 }}>{t('market.posted', { date: formatDate(ad.created_at, lang) })}</p>
    </article>
  )
}

export default Component
