import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { formatDay, formatRating } from '../lib/format'
import { averageStars, fetchVerifiedReviews, type VerifiedReview } from '../lib/reviews'
import { StarRow } from './Stars'

/** Shop page: reviews of real customers (a checked-in booking or a used coupon), approved by Yousef.
 *  Shown for shops with bookings or coupons (subscribed shops), or when there are reviews. */
export function VerifiedReviews({ listingId, canReview }: { listingId: number; canReview: boolean }) {
  const t = useT()
  const lang = useLang()
  const [rows, setRows] = useState<VerifiedReview[] | null>(null)
  useEffect(() => { fetchVerifiedReviews(listingId).then(setRows).catch(() => setRows([])) }, [listingId])
  if (rows === null || (rows.length === 0 && !canReview)) return null
  const avg = averageStars(rows)
  return (
    <section className="stack verified-reviews" aria-labelledby="vr-title">
      <div className="section-head">
        <h2 id="vr-title" className="section-title" style={{ margin: 0 }}>{t('review.sectionTitle')}</h2>
        {avg !== null && (
          <span className="rating"><span className="rating__star" aria-hidden>★</span><b>{formatRating(avg, lang)}</b><span className="muted">({rows.length})</span></span>
        )}
      </div>
      <p className="muted verified-reviews__why">✓ {t('review.why')}</p>
      {rows.length === 0 ? <p className="muted" style={{ margin: 0 }}>{t('review.none')}</p> : (
        <ul className="reviews">
          {rows.map((r) => (
            <li key={r.id} className="card">
              <div className="review__head">
                <StarRow stars={r.stars} />
                <b dir="auto">{r.author_name || t('listing.anonymous')}</b>
                <span className="badge badge--verified">✓ {t(r.proof_kind === 'booking' ? 'review.viaBooking' : 'review.viaCoupon')}</span>
              </div>
              {r.body && <p dir="auto" style={{ margin: '6px 0 0' }}>{r.body}</p>}
              <span className="muted" style={{ fontSize: 13 }}>{t('review.visited', { date: formatDay(r.visited_on, lang) })}</span>
            </li>
          ))}
        </ul>
      )}
      {canReview && <Link className="btn btn--ghost" to={localePath(lang, '/review')}>⭐ {t('review.write')}</Link>}
    </section>
  )
}
