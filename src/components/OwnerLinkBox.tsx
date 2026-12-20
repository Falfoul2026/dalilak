import { useEffect, useState } from 'react'
import { useLang, useT } from '../i18n'
import { localePath, siteHref } from '../i18n/langs'
import { adminHasOwnerLink, adminOwnerLink, adminRevokeOwnerLink } from '../lib/admin'
import { waLink } from '../lib/owner'
import type { Listing } from '../lib/types'

/** Full address of the shop dashboard with its private key (after "#", so it is never sent to a server log). */
export function ownerUrl(lang: Parameters<typeof localePath>[0], key: string): string {
  const site = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '')
  const path = localePath(lang, '/owner')
  const base = site ? siteHref(site, path) : `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}${path}`
  return `${base}#k=${key}`
}

/** Admin: private dashboard link for a subscribed shop (Yousef sends it to the owner on WhatsApp). */
export function OwnerLinkBox({ listing }: { listing: Listing }) {
  const t = useT()
  const lang = useLang()
  const [has, setHas] = useState<boolean | null | undefined>(undefined)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)

  useEffect(() => { adminHasOwnerLink(listing.id).then(setHas).catch(() => setHas(false)) }, [listing.id])
  if (has === undefined) return null
  if (has === null) return <section className="card stack"><h2 className="section-title">{t('owner.adminTitle')}</h2><p className="muted">{t('owner.adminNeedsSql')}</p></section>

  const make = async () => {
    if (has && !window.confirm(t('owner.adminReplaceConfirm'))) return
    setBusy(true); setErr(false)
    try { setUrl(ownerUrl(lang, await adminOwnerLink(listing.id))); setHas(true) } catch { setErr(true) } finally { setBusy(false) }
  }
  const revoke = async () => {
    if (!window.confirm(t('owner.adminRevokeConfirm'))) return
    setBusy(true)
    try { await adminRevokeOwnerLink(listing.id); setHas(false); setUrl('') } catch { setErr(true) } finally { setBusy(false) }
  }
  const wa = url ? waLink(listing.phone, t('owner.adminWaText', { shop: listing.name, url })) : null
  return (
    <section className="card stack">
      <h2 className="section-title">{t('owner.adminTitle')}</h2>
      <p className="muted" style={{ margin: 0 }}>{t('owner.adminIntro')}</p>
      {!listing.premium_active && <p className="form__error">{t('owner.adminNotSubscribed')}</p>}
      <p style={{ margin: 0 }}>{has ? t('owner.adminHasLink') : t('owner.adminNoLink')}</p>
      {url && (
        <>
          <input readOnly dir="ltr" value={url} onFocus={(e) => e.currentTarget.select()} />
          <p className="muted" style={{ margin: 0 }}>{t('owner.adminOnce')}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--ghost" onClick={() => void navigator.clipboard?.writeText(url)}>{t('owner.adminCopy')}</button>
            {wa && <a className="btn btn--whatsapp" href={wa} target="_blank" rel="noopener">{t('owner.adminSendWa')}</a>}
          </div>
        </>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn" disabled={busy} onClick={() => void make()}>{has ? t('owner.adminNewLink') : t('owner.adminMakeLink')}</button>
        {has && <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void revoke()}>{t('owner.adminRevoke')}</button>}
      </div>
      {err && <p className="form__error">{t('admin.error')}</p>}
    </section>
  )
}
