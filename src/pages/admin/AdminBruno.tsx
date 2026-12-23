import { useEffect, useState, type FormEvent } from 'react'
import { useLang, useT } from '../../i18n'
import { TranslationsBox } from '../../components/TranslationsBox'
import { adminSaveI18n, type I18nText } from '../../lib/i18nText'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { ErrorBox, Loading } from '../../components/ListState'
import { BrunoFace } from '../../components/BrunoFace'
import { adminAllListings, adminAllOffers } from '../../lib/admin'
import {
  BRUNO_LINK_KEYS, adminBrunoPicks, adminDeleteBrunoPick, adminSaveBrunoPick, adminSaveBrunoSettings, fetchBrunoSettings, thisWeek,
  type BrunoPickInput, type BrunoPickRow,
} from '../../lib/bruno'
import { formatDay } from '../../lib/format'
import { todayBrussels, type Offer } from '../../lib/offers'
import type { Listing } from '../../lib/types'

export function Component() {
  return <AdminGate><AdminBruno /></AdminGate>
}

/** Bruno: his channel links (shown on Home) and «برونو بيرشّح», the pick of the week. */
function AdminBruno() {
  return (
    <section className="stack">
      <AdminTabs active="bruno" />
      <Picks />
      <Links />
    </section>
  )
}

function Links() {
  const t = useT()
  const [f, setF] = useState<Record<string, string> | null>(null)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    void fetchBrunoSettings().then((s) => setF(Object.fromEntries(BRUNO_LINK_KEYS.map((k) => [k, s[k] ?? '']))))
  }, [])
  if (!f) return <Loading />
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(t('admin.saving'))
    try { await adminSaveBrunoSettings(f); setMsg(t('admin.saved')) } catch (err) { setMsg(t('admin.error', { msg: (err as Error).message })) }
  }
  return (
    <form className="card form" onSubmit={(e) => void save(e)}>
      <h2 className="section-title" style={{ margin: 0 }}>🔗 {t('admin.brunoLinks')}</h2>
      {BRUNO_LINK_KEYS.map((k) => (
        <label key={k}>{t(`admin.bruno_${k}`)}
          <input dir="ltr" type="url" pattern="https://.*" placeholder="https://" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </label>
      ))}
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('admin.brunoLinksHint')}</p>
      {msg && <p className="form__msg" role="status">{msg}</p>}
      <button className="btn">{t('admin.save')}</button>
    </form>
  )
}

function Picks() {
  const t = useT()
  const lang = useLang()
  const [picks, setPicks] = useState<BrunoPickRow[] | null>(null)
  const [shops, setShops] = useState<Listing[]>([])
  const [offers, setOffers] = useState<Offer[]>([])
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const week = thisWeek()
  const empty: BrunoPickInput = { listing_id: '', offer_id: '', note: '', starts_on: week.from, ends_on: week.to, is_paid: false }
  const [f, setF] = useState<BrunoPickInput>(empty)
  const [i18n, setI18n] = useState<I18nText>({})
  const [editing, setEditing] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    setError(false)
    Promise.all([adminBrunoPicks(), adminAllListings(), adminAllOffers()])
      .then(([p, l, o]) => { setPicks(p); setShops(l.filter((x) => x.status === 'active')); setOffers(o) })
      .catch(() => setError(true))
  }, [tick])
  if (error) return <ErrorBox onRetry={() => setTick((n) => n + 1)} />
  if (!picks) return <Loading />
  const shopName = (id: number) => shops.find((s) => s.id === id)?.name ?? `#${id}`
  const shopOffers = offers.filter((o) => String(o.listing_id) === f.listing_id)
  const today = todayBrussels()
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(t('admin.saving'))
    try {
      const id = await adminSaveBrunoPick(editing, f)
      const trError = await adminSaveI18n('pick', id, i18n, picks.find((p) => p.id === id)?.i18n).then(() => '', (err: Error) => err.message)
      setMsg(trError ? t('admin.trError', { msg: trError }) : t('admin.saved')); setF(empty); setI18n({}); setEditing(null); setTick((n) => n + 1)
    } catch (err) { setMsg(t('admin.error', { msg: (err as Error).message })) }
  }
  const remove = async (id: number) => {
    if (!window.confirm(t('admin.brunoDeleteConfirm'))) return
    try { await adminDeleteBrunoPick(id); setTick((n) => n + 1) } catch (err) { setMsg(t('admin.error', { msg: (err as Error).message })) }
  }
  const edit = (p: BrunoPickRow) => {
    setEditing(p.id)
    setI18n(p.i18n ?? {})
    setF({ listing_id: String(p.listing_id), offer_id: p.offer_id ? String(p.offer_id) : '', note: p.note ?? '', starts_on: p.starts_on, ends_on: p.ends_on, is_paid: p.is_paid })
  }
  return (
    <>
      <form className="card form" onSubmit={(e) => void save(e)}>
        <h2 className="section-title bruno-admin__title" style={{ margin: 0 }}><BrunoFace size={36} /> {t('bruno.pickTitle')}</h2>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('admin.brunoPickHint')}</p>
        <label>{t('admin.brunoShop')}
          <select required value={f.listing_id} onChange={(e) => setF({ ...f, listing_id: e.target.value, offer_id: '' })}>
            <option value="">—</option>
            {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>{t('admin.brunoOffer')}
          <select value={f.offer_id} onChange={(e) => setF({ ...f, offer_id: e.target.value })} disabled={shopOffers.length === 0}>
            <option value="">{t('admin.brunoNoOffer')}</option>
            {shopOffers.map((o) => <option key={o.id} value={o.id}>{`-${o.discount_percent}% · ${o.title}`}</option>)}
          </select>
        </label>
        <label>{t('admin.brunoNote')}
          <input dir="auto" maxLength={200} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={t('admin.brunoNoteHint')} />
        </label>
        <TranslationsBox value={i18n} onChange={setI18n} fields={[{ key: 'note', label: t('admin.brunoNote'), text: f.note, max: 200 }]} />
        <div className="form__row">
          <label>{t('admin.brunoFrom')}<input type="date" required value={f.starts_on} onChange={(e) => setF({ ...f, starts_on: e.target.value })} /></label>
          <label>{t('admin.brunoTo')}<input type="date" required min={f.starts_on} value={f.ends_on} onChange={(e) => setF({ ...f, ends_on: e.target.value })} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={f.is_paid} onChange={(e) => setF({ ...f, is_paid: e.target.checked })} /> {t('admin.brunoPaid')}</label>
        {msg && <p className="form__msg" role="status">{msg}</p>}
        <div className="section-head">
          <button className="btn">{editing ? t('admin.save') : t('admin.brunoAdd')}</button>
          {editing && <button type="button" className="btn-link" onClick={() => { setEditing(null); setF(empty); setI18n({}) }}>{t('admin.brunoCancel')}</button>}
        </div>
      </form>
      {picks.length > 0 && (
        <ul className="card stack bruno-admin__list">
          {picks.map((p) => {
            const now = p.starts_on <= today && p.ends_on >= today
            return (
              <li key={p.id} className="bruno-admin__row">
                <span>
                  <b dir="auto">{shopName(p.listing_id)}</b>{p.offer_id ? ' · 🏷️' : ''}
                  {p.is_paid && <span className="offer-card__ad">{t('banners.ad')}</span>}
                  {now && <span className="badge badge--featured">{t('admin.stRunning')}</span>}
                  <br />
                  <span className="muted">{formatDay(p.starts_on, lang)} – {formatDay(p.ends_on, lang)}</span>
                </span>
                <span className="bruno-admin__actions">
                  <button type="button" className="btn-link" onClick={() => edit(p)}>{t('admin.edit')}</button>
                  <button type="button" className="btn-link" onClick={() => void remove(p.id)}>{t('admin.delete')}</button>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
