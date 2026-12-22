import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { typeLabel } from '../data/typeLabels'
import { photoUrl } from '../lib/listings'
import type { Listing } from '../lib/types'
import { FeaturedBadge, VerifyArabicTag } from './Badges'
import { RatingLine } from './Stars'
import { hasHours, openNow } from '../lib/hours'
import { SaveButton } from './SaveButton'

/** One row in a list. `featured` shows the paid label; pass it whenever the card's position comes from payment. */
export function ListingCard({ l, featured, rank }: { l: Listing; featured?: boolean; rank?: number }) {
  const t = useT()
  const lang = useLang()
  const showLogo = l.premium_active && l.logo_path
  return (
    <div className="listing-card-wrap">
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
        {l.premium_active && (l.temp_closed || hasHours(l.hours)) && (() => {
          const open = !l.temp_closed && openNow(l.hours)
          return <span className={`open-badge open-badge--${open ? 'open' : 'closed'}`}>{l.temp_closed ? t('hours.tempClosed') : open ? t('hours.openNow') : t('hours.closedNow')}</span>
        })()}
        {(featured || !l.language_verified) && (
          <span className="listing-card__badges">
            {featured && <FeaturedBadge />}
            {!l.language_verified && <VerifyArabicTag />}
          </span>
        )}
      </span>
    </Link>
    <SaveButton listingId={l.id} compact />
    </div>
  )
}
