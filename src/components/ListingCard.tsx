import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { typeLabel } from '../data/typeLabels'
import { photoUrl } from '../lib/listings'
import type { Listing } from '../lib/types'
import { FeaturedBadge, VerifyArabicTag } from './Badges'
import { RatingLine } from './Stars'
import { distanceParts } from '../lib/nearby'

/** One row in a list. `featured` shows the paid label; pass it whenever the card's position comes from payment.
 *  `km`: distance from the visitor («الأقرب لي»). */
export function ListingCard({ l, featured, rank, km }: { l: Listing; featured?: boolean; rank?: number; km?: number }) {
  const t = useT()
  const lang = useLang()
  const showLogo = l.premium_active && l.logo_path
  return (
    <Link to={localePath(lang, `/l/${l.slug}`)} className={`listing-card${featured ? ' listing-card--featured' : ''}`}>
      {rank !== undefined && <span className="listing-card__rank" aria-label={t('top.rank', { n: rank })}>{rank}</span>}
      {/* Logo only for premium listings; free listings stay text-only. */}
      {showLogo && (
        <span className="listing-card__thumb" aria-hidden>
          <img src={photoUrl(l.logo_path!)} alt="" loading="lazy" width={52} height={52} />
        </span>
      )}
      <span className="listing-card__body">
        <span className="listing-card__name" dir="auto">{l.name}</span>
        <span className="listing-card__meta">
          {[typeLabel(l.type_label, lang) || t(`categories.${l.category}`), l.city].filter(Boolean).join(' · ')}
        </span>
        <RatingLine rating={l.rating_google} count={l.reviews_google} />
        {km !== undefined && (() => { const p = distanceParts(km); return <span className="listing-card__dist">📍 <bdi>{t(`near.${p.unit}`, { d: p.d })}</bdi></span> })()}
        {(featured || !l.language_verified) && (
          <span className="listing-card__badges">
            {featured && <FeaturedBadge />}
            {!l.language_verified && <VerifyArabicTag />}
          </span>
        )}
      </span>
    </Link>
  )
}
