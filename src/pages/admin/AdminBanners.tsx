import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { MissingTranslations } from '../../components/TranslationsBox'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { ErrorBox, Loading } from '../../components/ListState'
import { adminAllBanners, adminSetBannerOrder, bannerState } from '../../lib/admin'
import { bannerImageUrl, bannerPlace, HOME_AD_SLOTS, type Banner } from '../../lib/banners'

export function Component() {
  return <AdminGate><AdminBanners /></AdminGate>
}

const STATE_KEY = { running: 'admin.stRunning', scheduled: 'admin.stScheduled', expired: 'admin.stExpired', hidden: 'admin.stHidden', noimage: 'admin.stNoImage' } as const

function AdminBanners() {
  const t = useT()
  const lang = useLang()
  const [items, setItems] = useState<Banner[] | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setError('')
    adminAllBanners().then(setItems).catch((e) => setError((e as Error).message))
  }, [tick])
  // Running banners in their Home order (place 1 = newest, see sortBanners); the rest below.
  const running = (items ?? []).filter((b) => bannerState(b) === 'running')
  const others = (items ?? []).filter((b) => bannerState(b) !== 'running')
  const move = async (i: number, dir: -1 | 1) => {
    const ids = running.map((b) => b.id)
    ;[ids[i], ids[i + dir]] = [ids[i + dir], ids[i]]
    setBusy(true)
    try {
      await adminSetBannerOrder(ids)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      setTick((n) => n + 1)
    }
  }
  const row = (b: Banner, extra?: ReactNode) => {
    const st = bannerState(b)
    return (
      <>
        <span className="admin-thumb admin-thumb--wide" aria-hidden>{b.image_path ? <img src={bannerImageUrl(b.image_path)} alt="" loading="lazy" /> : '🖼️'}</span>
        <Link to={localePath(lang, `/admin/banners/${b.id}`)} className="admin-row__main">
          <b dir="auto">{b.title}</b>
          {extra}
          <span className="muted" dir="ltr">{[b.starts_on, b.ends_on].map((d) => d ?? '…').join(' → ')}</span>
          <span className="admin-row__tags"><span className={`badge ${st === 'running' ? 'badge--verified' : 'badge--verify'}`}>{t(STATE_KEY[st])}</span><MissingTranslations i18n={b.i18n} fields={{ title: b.title }} /></span>
        </Link>
      </>
    )
  }
  return (
    <section className="stack">
      <AdminTabs active="banners" />
      <Link className="btn" to={localePath(lang, '/admin/banners/new')}>+ {t('admin.addBanner')}</Link>
      {error ? <><p className="form__error">{t('admin.error', { msg: error })}</p><ErrorBox onRetry={() => setTick((n) => n + 1)} /></> : items === null ? <Loading /> : (
        <>
          <p className="muted" style={{ margin: 0 }}>{t('admin.bannersCount', { count: items.length })}</p>
          <h2 className="section-title">{t('admin.adPlacesTitle')}</h2>
          <p className="muted" style={{ margin: 0 }}>{t('admin.adPlacesHint')}</p>
          {running.length === 0 ? <p className="muted">—</p> : (
            <ul className="admin-list">
              {running.map((b, i) => {
                const place = bannerPlace(i)
                return (
                  <li key={b.id} className="admin-row">
                    <span className="admin-place" aria-label={`${place}`}>{place}</span>
                    {row(b, <>
                      <span className="muted">{t(`admin.adPlace${place}`)}</span>
                      {running.length > HOME_AD_SLOTS && <span className="muted">↔ {t('admin.adShared')}</span>}
                    </>)}
                    <span className="admin-move">
                      <button type="button" className="btn btn--ghost" disabled={busy || i === 0} onClick={() => void move(i, -1)} aria-label={t('admin.moveUp')}>▲</button>
                      <button type="button" className="btn btn--ghost" disabled={busy || i === running.length - 1} onClick={() => void move(i, 1)} aria-label={t('admin.moveDown')}>▼</button>
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
          {others.length > 0 && (
            <>
              <h2 className="section-title">{t('admin.adNotRunning')}</h2>
              <ul className="admin-list">
                {others.map((b) => (
                  <li key={b.id} className="admin-row">
                    <span className="admin-place admin-place--off" aria-hidden>–</span>
                    {row(b)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  )
}

export default Component
