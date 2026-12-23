import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { MissingTranslations } from '../../components/TranslationsBox'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { ErrorBox, Loading } from '../../components/ListState'
import { adminAllOffers } from '../../lib/admin'
import { OFFER_STATE_KEY, offerState, type Offer } from '../../lib/offers'

export function Component() {
  return <AdminGate><AdminOffers /></AdminGate>
}

const ORDER = { running: 0, scheduled: 1, off: 2, expired: 3 } as const

function AdminOffers() {
  const t = useT()
  const lang = useLang()
  const [items, setItems] = useState<Offer[] | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    setError('')
    adminAllOffers()
      .then((rows) => setItems([...rows].sort((a, b) => ORDER[offerState(a)] - ORDER[offerState(b)] || a.ends_on.localeCompare(b.ends_on))))
      .catch((e) => setError((e as Error).message))
  }, [tick])
  return (
    <section className="stack">
      <AdminTabs active="offers" />
      <Link className="btn" to={localePath(lang, '/admin/offers/new')}>+ {t('admin.addOffer')}</Link>
      {error ? <><p className="form__error">{t('admin.error', { msg: error })}</p><ErrorBox onRetry={() => setTick((n) => n + 1)} /></> : items === null ? <Loading /> : (
        <>
          <p className="muted" style={{ margin: 0 }}>{t('admin.offersCount', { count: items.length })}</p>
          <ul className="admin-list">
            {items.map((o) => {
              const st = offerState(o)
              return (
                <li key={o.id} className="admin-row">
                  <span className="admin-thumb offer-thumb" aria-hidden dir="ltr">-{o.discount_percent}%</span>
                  <Link to={localePath(lang, `/admin/offers/${o.id}`)} className="admin-row__main">
                    <b dir="auto">{o.listing?.name ?? '?'}</b>
                    <span dir="auto">{o.title}</span>
                    <span className="muted" dir="ltr">{o.starts_on} → {o.ends_on}</span>
                    <span className="admin-row__tags"><span className={`badge ${st === 'running' ? 'badge--verified' : 'badge--verify'}`}>{t(OFFER_STATE_KEY[st])}</span><MissingTranslations i18n={o.i18n} fields={{ title: o.title, description: o.description }} /></span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

export default Component
