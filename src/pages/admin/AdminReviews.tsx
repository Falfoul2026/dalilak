import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { Empty, ErrorBox, Loading } from '../../components/ListState'
import { StarRow } from '../../components/Stars'
import { formatDay } from '../../lib/format'
import { adminAllReviews, adminDeleteReview, adminSetReview, type VerifiedReview } from '../../lib/reviews'

export function Component() {
  return <AdminGate><AdminReviews /></AdminGate>
}

type Row = Awaited<ReturnType<typeof adminAllReviews>>[number]

/** Verified reviews: new ones wait here until Yousef approves (public) or rejects them. */
function AdminReviews() {
  const t = useT()
  const lang = useLang()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const [show, setShow] = useState<VerifiedReview['status']>('pending')
  useEffect(() => { setError(false); adminAllReviews().then(setRows).catch(() => setError(true)) }, [tick])
  const act = async (fn: () => Promise<void>) => { try { await fn(); setTick((n) => n + 1) } catch (e) { window.alert((e as Error).message) } }
  const shown = rows?.filter((r) => r.status === show) ?? []
  const count = (s: VerifiedReview['status']) => rows?.filter((r) => r.status === s).length ?? 0
  return (
    <section className="stack">
      <AdminTabs active="reviews" />
      <p className="muted" style={{ margin: 0 }}>{t('admin.reviewsHint')}</p>
      <div className="segmented">
        {(['pending', 'approved', 'rejected'] as const).map((s) => (
          <button key={s} type="button" aria-current={show === s ? 'true' : undefined} onClick={() => setShow(s)}>{t(`admin.review_${s}`)} ({count(s)})</button>
        ))}
      </div>
      {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} /> : rows === null ? <Loading /> : shown.length === 0 ? <Empty text={t('admin.reviewsEmpty')} /> : (
        <ul className="reviews">
          {shown.map((r) => (
            <li key={r.id} className="card stack" style={{ gap: 6 }}>
              <div className="review__head">
                <StarRow stars={r.stars} />
                {r.listing && <Link to={localePath(lang, `/l/${r.listing.slug}`)} dir="auto"><b>{r.listing.name}</b></Link>}
                <span className="badge badge--verified">✓ {t(r.proof_kind === 'booking' ? 'review.viaBooking' : 'review.viaCoupon')}</span>
              </div>
              {r.body && <p dir="auto" style={{ margin: 0 }}>{r.body}</p>}
              <span className="muted" style={{ fontSize: 13 }}>{r.author_name || t('listing.anonymous')} · {t('review.visited', { date: formatDay(r.visited_on, lang) })}</span>
              <div className="bruno-admin__actions">
                {r.status !== 'approved' && <button type="button" className="btn" onClick={() => void act(() => adminSetReview(r.id, 'approved'))}>✓ {t('admin.reviewApprove')}</button>}
                {r.status !== 'rejected' && <button type="button" className="btn btn--ghost" onClick={() => void act(() => adminSetReview(r.id, 'rejected'))}>{t('admin.reviewReject')}</button>}
                <button type="button" className="btn-link" onClick={() => { if (window.confirm(t('admin.reviewDeleteConfirm'))) void act(() => adminDeleteReview(r.id)) }}>{t('admin.delete')}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
