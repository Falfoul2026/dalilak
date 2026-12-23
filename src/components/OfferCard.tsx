import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { CATEGORIES } from '../data/categories'
import { photoUrl } from '../lib/listings'
import { formatDay } from '../lib/format'
import { trText } from '../lib/i18nText'
import { daysLeft, isNewOffer, type Offer } from '../lib/offers'
import { publicUrl } from '../lib/native'
import { whatsappShareUrl } from '../lib/share'
import { IconWhatsapp } from './Icons'
import { CouponButton } from './CouponButton'
import { TranslateLink } from './TranslateLink'

/** "Ends in 3 days" in the visitor's language (Arabic has its own forms for 1 and 2). */
export function useEndsLabel() {
  const t = useT()
  return (endsOn: string) => {
    const n = daysLeft(endsOn)
    if (n <= 0) return t('offers.endsToday')
    if (n === 1) return t('offers.endsTomorrow')
    if (n === 2) return t('offers.endsInTwo')
    return t(n <= 10 ? 'offers.endsIn' : 'offers.endsInMany', { n })
  }
}

/** One offer: shop logo and name, big "-20%" badge, title, conditions, dates and days left. Opens the shop's page
 *  (on the shop's own page, `showShop={false}`, it is not a link).
 *  Offers of featured (paid) shops carry the small "إعلان" label, like the banners (EU rules on advertising). */
export function OfferCard({ o, showShop = true }: { o: Offer; showShop?: boolean }) {
  const t = useT()
  const lang = useLang()
  const ends = useEndsLabel()
  const shop = o.listing!
  const paid = shop.premium_active
  const icon = CATEGORIES.find((c) => c.slug === shop.category)?.icon ?? '🏷️'
  const n = daysLeft(o.ends_on)
  const title = trText(o.i18n, 'title', o.title, lang)
  const description = trText(o.i18n, 'description', o.description, lang)
  const body = (
    <>
      <span className="offer-card__pct" aria-label={`${o.discount_percent}% ${t('offers.off')}`}>
        <b dir="ltr">-{o.discount_percent}%</b>
      </span>
      <span className="offer-card__body">
        {showShop && (
          <span className="offer-card__shop">
            <span className="offer-card__logo" aria-hidden>
              {paid && shop.logo_path ? <img src={photoUrl(shop.logo_path)} alt="" loading="lazy" width={28} height={28} /> : icon}
            </span>
            <span className="offer-card__name" dir="auto">{shop.name}</span>
            {paid && <span className="offer-card__ad">{t('banners.ad')}</span>}
          </span>
        )}
        <span className="offer-card__title" dir="auto">
          {isNewOffer(o) && <span className="offer-card__new">{t('offers.new')}</span>}{title}
        </span>
        {description && <span className="offer-card__desc" dir="auto">{description}</span>}
        <span className="offer-card__meta">
          <span>{t('offers.dates', { from: formatDay(o.starts_on, lang), to: formatDay(o.ends_on, lang) })}</span>
          <span className={`offer-card__left${n <= 2 ? ' offer-card__left--soon' : ''}`}>{ends(o.ends_on)}</span>
        </span>
      </span>
    </>
  )
  const cls = `offer-card${paid ? ' offer-card--paid' : ''}`
  const shareText = t('offers.shareText', { pct: o.discount_percent, shop: shop.name, title, to: formatDay(o.ends_on, lang) })
  // The share link sits next to the card (a link can't be inside another link).
  return (
    <div className="offer-card-wrap">
      {showShop
        ? <Link to={localePath(lang, `/l/${shop.slug}`)} className={cls}>{body}</Link>
        : <div className={cls}>{body}</div>}
      <a className="offer-card__wa" href={whatsappShareUrl(shareText, publicUrl(localePath(lang, `/l/${shop.slug}`)))}
        target="_blank" rel="noopener" aria-label={t('offers.share')} title={t('offers.share')}><IconWhatsapp size={18} /></a>
      <TranslateLink text={`${title}\n${description}`.trim()} />
      {o.has_coupon && <CouponButton o={o} />}
    </div>
  )
}
