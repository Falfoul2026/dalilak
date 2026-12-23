import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { cityLabel } from '../data/cities'
import { localePath } from '../i18n/langs'
import { detailRows } from '../lib/adDetails'
import { trText } from '../lib/i18nText'
import { AD_CATEGORIES, adPhotoUrl, formatPrice, isFeaturedAd, isRental, type Ad } from '../lib/market'

export function AdCard({ ad }: { ad: Ad }) {
  const t = useT()
  const lang = useLang()
  const price = formatPrice(ad.price_eur, lang)?.concat(isRental(ad.category) ? ` ${t('housing.perMonth')}` : '') ?? null
  const icon = AD_CATEGORIES.find((c) => c.slug === ad.category)?.icon ?? '📦'
  // What a buyer of a business looks at first.
  const facts = ad.category === 'business' ? detailRows('business', ad.details).filter(([k]) => k === 'rent' || k === 'area' || k === 'lease') : []
  return (
    <Link to={localePath(lang, `/market/${ad.slug}`)} className={`ad-card${ad.status === 'sold' ? ' ad-card--sold' : ''}${isFeaturedAd(ad) ? ' ad-card--featured' : ''}`}>
      <span className="ad-card__photo">
        {ad.cover_path ? <img src={adPhotoUrl(ad.cover_path)} alt="" loading="lazy" /> : <span aria-hidden>{icon}</span>}
        {ad.status === 'sold' && <span className="ad-card__sold">{t('market.sold')}</span>}
      </span>
      <span className="ad-card__body">
        {isFeaturedAd(ad) && <span className="badge badge--featured ad-card__badge">{t('labels.featured')}</span>}
        <span className="ad-card__title" dir="auto">{trText(ad.i18n, 'title', ad.title, lang)}</span>
        <span className="ad-card__price">{price ?? t('market.priceOnRequest')}</span>
        <span className="ad-card__meta">{cityLabel(ad.city, lang)} · {t(`adCategories.${ad.category}`)}</span>
        {facts.length > 0 && <span className="ad-card__meta">{facts.map(([k, v]) => t(`shopSale.${k}`, { v: trText(ad.i18n, `d_${k}`, v, lang) })).join(' · ')}</span>}
      </span>
    </Link>
  )
}
