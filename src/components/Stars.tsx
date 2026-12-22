import { useLang, useT } from '../i18n'
import type { Lang } from '../i18n/langs'
import { formatNumber, formatRating } from '../lib/format'

/** "2,701 مراجعة", with the Arabic forms for 1, 2 and 3–10. */
export function reviewsText(t: ReturnType<typeof useT>, n: number, lang: Lang): string {
  const count = formatNumber(n, lang)
  if (n === 1) return t('list.reviewsOne')
  if (n === 2) return t('list.reviewsTwo', { count })
  const r = n % 100
  return t(r >= 3 && r <= 10 ? 'list.reviewsFew' : 'list.reviews', { count })
}

/** "★ 4.7 تقييم Google (2,701 مراجعة)": always says it is Google's rating, never Dalilak's
 *  (`labelled={false}` only where «تقييم Google» is already written beside it). */
export function RatingLine({ rating, count, labelled = true }: { rating: number | null; count: number; labelled?: boolean }) {
  const t = useT()
  const lang = useLang()
  if (rating === null || count === 0) return <span className="muted rating">{t('list.noRating')}</span>
  return (
    <span className="rating">
      <span className="rating__star" aria-hidden>★</span>
      <b>{formatRating(rating, lang)}</b>
      {labelled && <span className="rating__src">{t('list.googleRating')}</span>}
      <span className="muted">({reviewsText(t, count, lang)})</span>
    </span>
  )
}

export function StarRow({ stars }: { stars: number }) {
  return (
    <span className="star-row" aria-label={`${stars} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden className={i <= stars ? 'on' : ''}>★</span>)}
    </span>
  )
}
