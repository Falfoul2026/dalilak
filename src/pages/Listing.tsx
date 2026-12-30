import { useEffect, useState } from 'react'
import { Link, useLoaderData, useParams } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../i18n'
import { localePath, siteHref } from '../i18n/langs'
import { CATEGORIES } from '../data/categories'
import { cityLabel } from '../data/cities'
import { countryOfRegion } from '../data/provinces'
import { typeLabel } from '../data/typeLabels'
import { ArabicBadge, FeaturedBadge, VerifiedBadge } from '../components/Badges'
import { IconFlag, IconGlobe, IconMap, IconPhone, IconShare, IconWhatsapp } from '../components/Icons'
import { ListingCard } from '../components/ListingCard'
import { Loading } from '../components/ListState'
import { OfferCard } from '../components/OfferCard'
import { SaveButton } from '../components/SaveButton'
import { BookingBox, HoursBox } from '../components/ShopExtras'
import { TranslateLink } from '../components/TranslateLink'
import { VerifiedReviews } from '../components/VerifiedReviews'
import { RatingLine, StarRow } from '../components/Stars'
import { directionsUrl, formatDate, formatRating, pickLang, safeWebsite, telHref } from '../lib/format'
import { allPlaces, getListingBySlug, listingPhotos, listingReviews, photoUrl, track } from '../lib/listings'
import { isSupabaseConfigured } from '../lib/supabase'
import { flags } from '../lib/flags'
import { publicUrl, shareLink } from '../lib/native'
import { whatsappShareUrl } from '../lib/share'
import { hasHours } from '../lib/hours'
import { isBelgianMobile, waLink } from '../lib/owner'
import { similarPlaces } from '../lib/similar'
import { fetchRunningOffers, type Offer } from '../lib/offers'
import type { Listing, Photo, Review } from '../lib/types'

/** Build time: listing data goes into the static HTML for Google. */
export async function loader({ params }: { params: { slug?: string } }) {
  if (!import.meta.env.SSR) return null
  const { allActiveListings } = await import('../lib/ssrData')
  return (await allActiveListings()).find((l) => l.slug === params.slug) ?? null
}

/** Every active listing gets its own pre-rendered page. */
export async function getStaticPaths() {
  const { allActiveListings } = await import('../lib/ssrData')
  return (await allActiveListings()).map((l) => `l/${l.slug}`)
}

export function Component() {
  const t = useT()
  const lang = useLang()
  const { slug = '' } = useParams()
  const pre = useLoaderData() as Listing | null
  const [l, setL] = useState<Listing | null>(pre)
  const [missing, setMissing] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [offers, setOffers] = useState<Offer[]>([])
  const [similar, setSimilar] = useState<Listing[]>([])
  const [toast, setToast] = useState('')

  // Always refresh in the browser: premium status, phone etc. may have changed since the build.
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let alive = true
    setMissing(false)
    setL((old) => (old && old.slug !== slug ? null : old)) // from one shop to a similar one
    getListingBySlug(slug)
      .then((fresh) => {
        if (!alive) return
        if (fresh) setL(fresh)
        else { setL(null); setMissing(true) }
      })
      .catch(() => undefined)
    return () => { alive = false }
  }, [slug])

  const id = l?.id
  const premium = Boolean(l?.premium_active)
  useEffect(() => {
    if (!id) return
    track(id, 'view')
    listingReviews(id).then(setReviews).catch(() => setReviews([]))
    // running offers (loaded in the browser only, so dates are always current)
    fetchRunningOffers(id).then(setOffers).catch(() => setOffers([]))
  }, [id])
  useEffect(() => {
    if (!id || !premium) { setPhotos([]); return }
    listingPhotos(id).then(setPhotos).catch(() => setPhotos([]))
  }, [id, premium])

  // Other choices nearby, by rating. Not on the page of a subscribed shop: it pays for its page.
  useEffect(() => {
    setSimilar([])
    if (!l || premium || !isSupabaseConfigured) return
    let alive = true
    allPlaces(l.category, countryOfRegion(l.province), 'rating')
      .then((all) => { if (alive) setSimilar(similarPlaces(l, all)) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [id, premium]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!l) {
    return missing
      ? <section><h1 className="page-title">{t('notFound.title')}</h1><p className="muted">{t('listing.notFound')}</p><Link to={localePath(lang, '/')}>{t('common.back')}</Link></section>
      : <Loading />
  }

  const kind = typeLabel(l.type_label, lang) || t(`categories.${l.category}`)
  const place = cityLabel(l.city, lang) || t(`provinces.${l.province}`)
  const comma = lang === 'ar' ? '، ' : ', '
  const website = premium ? safeWebsite(l.website) : null           // website link is premium only
  // Every shop gets a short description: the admin's text (free shops: its first part), or one made from the data.
  const written = pickLang(l.description, lang).trim()
  const description = !written ? t('listing.autoDesc', { kind, place, country: t(`country.names.${countryOfRegion(l.province) ?? 'BE'}`) }) : premium ? written : shorten(written)
  // Arabic only when Yousef checked it himself; the imported data just assumed it.
  const spoken = l.languages.filter((c) => c !== 'ar' || l.arabic_verified_on)
  const offer = premium ? pickLang(l.offer_text, lang) : ''
  const gallery = photos.filter((p) => p.kind === 'gallery')
  const siteUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '')
  const pageUrl = siteUrl ? siteHref(siteUrl, localePath(lang, `/l/${l.slug}`)) : undefined

  const ask = isBelgianMobile(l.phone) ? waLink(l.phone, t('listing.askText', { shop: l.name })) : null

  const share = async () => {
    track(l.id, 'share')
    // always the public website address (inside the app the page itself is on https://localhost)
    const url = publicUrl(localePath(lang, `/l/${l.slug}`))
    try {
      if (!(await shareLink({ title: l.name, text: `${l.name} – ${kind}`, url }))) {
        await navigator.clipboard.writeText(url)
        setToast(t('listing.linkCopied'))
        setTimeout(() => setToast(''), 2500)
      }
    } catch { /* user cancelled */ }
  }

  return (
    <article className="listing">
      <Head>
        <title>{`${l.name} – ${kind}${comma}${place} | ${t('app.name')}`}</title>
        <meta name="description" content={[kind, l.address, l.phone].filter(Boolean).join(' · ')} />
        <meta property="og:title" content={l.name} />
        <meta property="og:description" content={`${kind} · ${place}`} />
        <meta property="og:type" content="business.business" />
        {pageUrl && <meta property="og:url" content={pageUrl} />}
        <script type="application/ld+json">{JSON.stringify(jsonLd(l, kind, pageUrl, website))}</script>
      </Head>

      <header className="listing__head">
        {premium && l.logo_path
          ? <img className="listing__logo" src={photoUrl(l.logo_path)} alt="" width={72} height={72} />
          : <span className="listing__logo listing__logo--icon" aria-hidden>{CATEGORIES.find((c) => c.slug === l.category)?.icon ?? '🏪'}</span>}
        <div>
          <h1 className="listing__name" dir="auto">{l.name}</h1>
          <p className="listing__kind">{kind} · {place}</p>
          <div className="listing__badges">
            {premium && <FeaturedBadge />}
            {premium && l.is_verified && <VerifiedBadge />}
            <ArabicBadge l={l} withDate />
          </div>
        </div>
      </header>

      <div className="actions" role="group">
        {l.phone && <a className="action" href={telHref(l.phone)} onClick={() => track(l.id, 'call')}><IconPhone /><span>{t('listing.call')}</span></a>}
        <a className="action" href={directionsUrl(l.name, l.address, l.city)} target="_blank" rel="noopener" onClick={() => track(l.id, 'directions')}><IconMap /><span>{t('listing.directions')}</span></a>
        {website && <a className="action" href={website} target="_blank" rel="noopener" onClick={() => track(l.id, 'website')}><IconGlobe /><span>{t('listing.website')}</span></a>}
        <a className="action" href={whatsappShareUrl(`${l.name} – ${kind}${comma}${place}`, publicUrl(localePath(lang, `/l/${l.slug}`)))}
          target="_blank" rel="noopener" aria-label={t('listing.shareWhatsapp')} onClick={() => track(l.id, 'share')}><IconWhatsapp /><span>{t('listing.whatsapp')}</span></a>
        <button type="button" className="action" onClick={() => void share()}><IconShare /><span>{t('listing.share')}</span></button>
        <SaveButton listingId={l.id} />
      </div>

      <section className="card"><h2 className="section-title">{t('listing.about')}</h2><p dir="auto" style={{ marginBottom: 0, whiteSpace: 'pre-line' }}>{description}</p><TranslateLink text={description} /></section>

      <HoursBox l={l} />
      <BookingBox l={l} />

      {offer && <div className="offer"><b>{t('listing.offer')}:</b> {offer}</div>}

      {offers.length > 0 && (
        <section className="listing-offers" aria-label={t('offers.onListing')}>
          <div className="listing-offers__head">
            <h2 className="section-title" style={{ margin: 0 }}>🏷️ {t('offers.onListing')}</h2>
            <Link to={localePath(lang, '/offers')}>{t('offers.seeAll')}</Link>
          </div>
          {offers.map((o) => <OfferCard key={o.id} o={o} showShop={false} />)}
        </section>
      )}

      <dl className="card details">
        {l.address && <><dt>{t('listing.address')}</dt><dd dir="auto"><a href={directionsUrl(l.name, l.address, l.city)} target="_blank" rel="noopener" onClick={() => track(l.id, 'directions')}>{l.address}</a></dd></>}
        {l.phone && <><dt>{t('listing.phone')}</dt><dd><a href={telHref(l.phone)} dir="ltr" onClick={() => track(l.id, 'call')}>{l.phone}</a></dd></>}
        {ask && <><dt>{t('listing.ask')}</dt><dd><a href={ask} target="_blank" rel="noopener">{t('listing.askWhatsapp')} ↗</a><br /><small className="muted">{t('listing.askHint')}</small></dd></>}
        {!(premium && l.rating_google == null) && <><dt>{t('listing.googleRating')}</dt>
        <dd><RatingLine rating={l.rating_google} count={l.reviews_google} labelled={false} /></dd></>}
        {l.app_reviews_count > 0 && l.app_rating_avg !== null && (
          <><dt>{t('listing.appRating')}</dt><dd><span className="rating"><span className="rating__star" aria-hidden>★</span><b>{formatRating(l.app_rating_avg, lang)}</b><span className="muted">({l.app_reviews_count})</span></span></dd></>
        )}
        {!hasHours(l.hours) && !l.temp_closed && <><dt>{t('hours.title')}</dt><dd><a href={directionsUrl(l.name, l.address, l.city)} target="_blank" rel="noopener" onClick={() => track(l.id, 'directions')}>{t('listing.hoursOnGoogle')} ↗</a></dd></>}
        {spoken.length > 0 && <><dt>{t('listing.languages')}</dt><dd>{spoken.map((c) => t(`langNames.${c}`, { defaultValue: c })).join(comma)}</dd></>}
        <dt>{t('listing.category')}</dt><dd>{t(`categories.${l.category}`)}</dd>
        {l.info_updated_on && <><dt>{t('listing.updated')}</dt><dd>{formatDate(`${l.info_updated_on}T12:00:00Z`, lang)}</dd></>}
      </dl>

      {gallery.length > 0 && (
        <section aria-label={t('listing.photos')}>
          <div className="gallery">
            {gallery.map((p) => <img key={p.id} src={photoUrl(p.storage_path)} alt="" loading="lazy" />)}
          </div>
        </section>
      )}

      <VerifiedReviews listingId={l.id} canReview={premium} />

      {(flags.userAccounts || (reviews?.length ?? 0) > 0) && <section className="stack">
        <h2 className="section-title">{t('listing.reviews')}</h2>
        {reviews === null ? <Loading /> : reviews.length === 0 ? <p className="muted">{t('listing.noReviews')}</p> : (
          <ul className="reviews">
            {reviews.map((r) => (
              <li key={r.id} className="card">
                <div className="review__head"><StarRow stars={r.stars} /><b dir="auto">{r.author || t('listing.anonymous')}</b><span className="muted">{formatDate(r.created_at, lang)}</span></div>
                {r.text && <p dir="auto">{r.text}</p>}
                {r.owner_reply && <blockquote className="review__reply"><b>{t('listing.ownerReply')}:</b> <span dir="auto">{r.owner_reply}</span></blockquote>}
              </li>
            ))}
          </ul>
        )}
        {flags.userAccounts && <Link className="btn btn--ghost" to={`${localePath(lang, '/login')}?next=${encodeURIComponent(localePath(lang, `/l/${l.slug}`))}`}>{t('listing.writeReview')}</Link>}
      </section>}

      {similar.length > 0 && (
        <section className="stack" aria-labelledby="similar-title">
          <h2 id="similar-title" className="section-title">{t('listing.similar')}</h2>
          {similar.map((p) => <ListingCard key={p.id} l={p} />)}
        </section>
      )}

      <div className="listing__footer">
        {/* Until visitor accounts exist, reports go to the email form (shop name and page are pre-filled). */}
        <Link to={flags.userAccounts ? `${localePath(lang, '/report')}?listing=${l.id}` : `${localePath(lang, '/report')}?shop=${encodeURIComponent(l.name)}&url=${encodeURIComponent(pageUrl ?? '')}`} className="muted-link"><IconFlag size={16} /> {t('listing.report')}</Link>
        {!l.owner_id && <Link to={flags.userAccounts ? `${localePath(lang, '/claim')}?listing=${l.id}` : localePath(lang, '/add')} className="muted-link">{t('listing.claim')}</Link>}
        {l.source === 'google_maps' && !premium && <p className="muted source-note">{t('labels.sourceNote')}</p>}
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </article>
  )
}

/** The first part of a text, cut at a word (free shops show a short description). */
function shorten(s: string, max = 160): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 80))}…`
}

/** schema.org LocalBusiness. Google ratings are not included (third-party ratings are not allowed in this markup). */
function jsonLd(l: Listing, kind: string, url: string | undefined, website: string | null) {
  return {
    '@context': 'https://schema.org',
    '@type': l.type_label === 'مسجد' ? 'Mosque' : ldType(l.category),
    name: l.name,
    description: kind,
    ...(url ? { url } : {}),
    ...(l.phone ? { telephone: l.phone } : {}),
    ...(l.address ? { address: { '@type': 'PostalAddress', streetAddress: l.address, addressLocality: l.city ?? undefined, addressCountry: 'BE' } } : {}),
    ...(l.lat && l.lng ? { geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng } } : {}),
    ...(website ? { sameAs: [website] } : {}),
    ...(l.app_reviews_count > 0 && l.app_rating_avg ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: l.app_rating_avg, reviewCount: l.app_reviews_count } } : {}),
  }
}

function ldType(category: string): string {
  return ({ food: 'Restaurant', meat: 'Store', sweets: 'Bakery', cloth: 'ClothingStore', beauty: 'BeautySalon', doc: 'MedicalBusiness', legal: 'LegalService', travel: 'TravelAgency', shipping: 'MovingCompany', edu: 'Organization' } as Record<string, string>)[category] ?? 'LocalBusiness'
}

export default Component
