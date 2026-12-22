import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { FeaturedBadge } from '../../components/Badges'
import { ErrorBox, Loading } from '../../components/ListState'
import { cityLabel } from '../../data/cities'
import { adminAllListings, adminSetArabicVerified, adminSetFeatured } from '../../lib/admin'
import { normalizeForSearch, telHref } from '../../lib/format'
import type { Listing } from '../../lib/types'

type Show = 'all' | 'featured' | 'hidden' | 'unverified'

export function Component() {
  return <AdminGate><AdminList /></AdminGate>
}

function AdminList() {
  const t = useT()
  const lang = useLang()
  const [items, setItems] = useState<Listing[] | null>(null)
  const [error, setError] = useState(false)
  const [q, setQ] = useState('')
  const [show, setShow] = useState<Show>('all')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setError(false)
    adminAllListings().then(setItems).catch(() => setError(true))
  }, [tick])

  const visible = useMemo(() => {
    const nq = normalizeForSearch(q)
    return (items ?? []).filter((l) =>
      (show === 'all' || (show === 'featured' ? l.premium_active : show === 'unverified' ? l.status === 'active' && !l.arabic_verified_on : l.status !== 'active')) &&
      (!nq || normalizeForSearch(`${l.name} ${l.city ?? ''} ${cityLabel(l.city, lang)} ${l.type_label ?? ''}`).includes(nq)))
  }, [items, q, show, lang])

  const toggleFeatured = async (l: Listing) => {
    setBusyId(l.id)
    try {
      await adminSetFeatured(l.id, !l.premium_active)
      setItems((prev) => prev?.map((x) => (x.id === l.id ? { ...x, is_premium: !l.premium_active, premium_until: null, premium_active: !l.premium_active } : x)) ?? null)
    } catch (e) {
      alert(t('admin.error', { msg: (e as Error).message }))
    } finally {
      setBusyId(null)
    }
  }

  const verifyArabic = async (l: Listing) => {
    setBusyId(l.id)
    try {
      const day = await adminSetArabicVerified(l.id, true)
      setItems((prev) => prev?.map((x) => (x.id === l.id ? { ...x, arabic_verified_on: day } : x)) ?? null)
    } catch (e) {
      alert((e as { code?: string }).code === 'PGRST202' ? t('admin.needsSql') : t('admin.error', { msg: (e as Error).message }))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="stack">
      <AdminTabs active="shops" />
      <Link className="btn" to={localePath(lang, '/admin/new')}>+ {t('admin.addShop')}</Link>
      <input className="input" type="search" placeholder={t('admin.search')} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="segmented">
        {(['all', 'featured', 'unverified', 'hidden'] as const).map((s) => (
          <button key={s} type="button" aria-pressed={show === s} onClick={() => setShow(s)}>
            {t(s === 'all' ? 'admin.all' : s === 'featured' ? 'admin.featuredOnly' : s === 'unverified' ? 'admin.unverifiedOnly' : 'admin.hiddenOnly')}
          </button>
        ))}
      </div>
      {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} /> : items === null ? <Loading /> : (
        <>
          <p className="muted" style={{ margin: 0 }}>{t('admin.count', { count: visible.length })}</p>
          <ul className="admin-list">
            {visible.map((l) => (
              <li key={l.id} className="admin-row">
                <Link to={localePath(lang, `/admin/l/${l.id}`)} className="admin-row__main">
                  <b dir="auto">{l.name}</b>
                  <span className="muted">{[cityLabel(l.city, lang), l.type_label].filter(Boolean).join(' · ')}</span>
                  <span className="admin-row__tags">
                    {l.premium_active && <FeaturedBadge />}
                    {l.status !== 'active' && <span className="badge badge--verify">{l.status === 'hidden' ? t('admin.hidden') : l.status}</span>}
                  </span>
                </Link>
                {show === 'unverified' && (
                  <span className="admin-row__verify">
                    {l.phone && <a className="btn btn--ghost" href={telHref(l.phone)} aria-label={`${t('listing.call')} ${l.name}`}>📞</a>}
                    <button type="button" className="btn" disabled={busyId === l.id} aria-label={`${t('admin.arabicOn')} – ${l.name}`} onClick={() => void verifyArabic(l)}>✓ {t('langNames.ar')}</button>
                  </span>
                )}
                {show !== 'unverified' && <label className="switch" title={t('admin.featured')}>
                  <input type="checkbox" checked={l.premium_active} disabled={busyId === l.id} onChange={() => void toggleFeatured(l)} />
                  <span className="visually-hidden">{t('admin.featured')}</span>
                  <span className="switch__ui" aria-hidden />
                </label>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default Component
