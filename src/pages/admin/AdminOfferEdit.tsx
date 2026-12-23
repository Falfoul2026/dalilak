import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { TranslationsBox } from '../../components/TranslationsBox'
import { adminSaveI18n, type I18nText } from '../../lib/i18nText'
import { AdminGate } from '../../components/AdminGate'
import { Loading } from '../../components/ListState'
import { adminAllListings, adminDeleteOffer, adminGetOffer, adminSaveOffer, type OfferInput } from '../../lib/admin'
import { normalizeForSearch, backArrow } from '../../lib/format'
import { OFFER_STATE_KEY, offerState, todayBrussels, type Offer } from '../../lib/offers'
import type { Listing } from '../../lib/types'

const empty = (): OfferInput => ({ listing_id: '', title: '', discount_percent: '', description: '', starts_on: todayBrussels(), ends_on: '', is_active: true, is_ramadan: false, has_coupon: false })

export function Component() {
  return <AdminGate><AdminOfferEdit /></AdminGate>
}

function AdminOfferEdit() {
  const t = useT()
  const lang = useLang()
  const navigate = useNavigate()
  const { id: idParam } = useParams()
  const id = idParam ? Number(idParam) : null
  const [offer, setOffer] = useState<Offer | null>(null)
  const [form, setForm] = useState<OfferInput | null>(id ? null : empty())
  const [shops, setShops] = useState<Listing[]>([])
  const [shopQ, setShopQ] = useState('')
  const [i18n, setI18n] = useState<I18nText>({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    adminAllListings().then(setShops).catch((e) => setMsg(t('admin.error', { msg: (e as Error).message })))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const load = async (oid: number) => {
    const o = await adminGetOffer(oid)
    if (!o) { setMsg(t('admin.error', { msg: 'not found' })); return }
    setOffer(o)
    setI18n(o.i18n ?? {})
    setForm({
      listing_id: String(o.listing_id), title: o.title, discount_percent: String(o.discount_percent), description: o.description ?? '',
      starts_on: o.starts_on, ends_on: o.ends_on, is_active: o.is_active, is_ramadan: Boolean(o.is_ramadan), has_coupon: Boolean(o.has_coupon),
    })
  }
  useEffect(() => {
    if (!id) { setOffer(null); setForm(empty()); setI18n({}); return }
    load(id).catch((e) => setMsg(t('admin.error', { msg: (e as Error).message })))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Shop dropdown: filtered by the search box, the chosen shop always stays in the list.
  const options = useMemo(() => {
    const nq = normalizeForSearch(shopQ)
    return shops.filter((s) => String(s.id) === form?.listing_id || !nq || normalizeForSearch(`${s.name} ${s.city ?? ''}`).includes(nq))
  }, [shops, shopQ, form?.listing_id])

  if (!form) return msg ? <div className="card">{msg}</div> : <Loading />
  const set = <K extends keyof OfferInput>(k: K, v: OfferInput[K]) => setForm({ ...form, [k]: v })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const pct = Number(form.discount_percent)
    if (!Number.isInteger(pct) || pct < 1 || pct > 100) { setMsg(t('admin.badPercent')); return }
    if (form.ends_on < form.starts_on) { setMsg(t('admin.badDates')); return }
    setBusy(true)
    setMsg(t('admin.saving'))
    try {
      const savedId = await adminSaveOffer(id, form)
      // The row itself is saved: a problem with the translations must not lead to saving it twice.
      const trError = await adminSaveI18n('offer', savedId, i18n, offer?.i18n).then(() => '', (err: Error) => err.message)
      if (!id) navigate(localePath(lang, `/admin/offers/${savedId}`), { replace: true })
      else if (!trError) await load(savedId)
      setMsg(trError ? t('admin.trError', { msg: trError }) : t('admin.saved'))
    } catch (err) {
      setMsg(t('admin.error', { msg: (err as Error).message }))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!id || !confirm(t('admin.confirmDeleteOffer'))) return
    setBusy(true)
    try {
      await adminDeleteOffer(id)
      navigate(localePath(lang, '/admin/offers'), { replace: true })
    } catch (err) {
      setMsg(t('admin.error', { msg: (err as Error).message }))
      setBusy(false)
    }
  }

  const st = offer ? offerState(offer) : null
  const shop = offer?.listing
  return (
    <section className="stack">
      <Link to={localePath(lang, '/admin/offers')}>{backArrow(lang)} {t('admin.back')}</Link>
      <h1 className="page-title" style={{ marginTop: 0 }} dir="auto">{id ? offer?.title ?? t('admin.editOffer') : t('admin.newOffer')}</h1>
      {st && (
        <p style={{ margin: 0, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`badge ${st === 'running' ? 'badge--verified' : 'badge--verify'}`}>{t(OFFER_STATE_KEY[st])}</span>
          {shop && <Link to={localePath(lang, `/l/${shop.slug}`)} dir="auto">{shop.name} ↗</Link>}
        </p>
      )}

      <form className="card form" onSubmit={(e) => void save(e)}>
        <fieldset>
          <legend>{t('admin.offerShop')}</legend>
          <input type="search" dir="auto" placeholder={t('admin.filterShops')} aria-label={t('admin.filterShops')} value={shopQ} onChange={(e) => setShopQ(e.target.value)} />
          <select className="select" required value={form.listing_id} onChange={(e) => set('listing_id', e.target.value)} aria-label={t('admin.offerShop')}>
            <option value="">{t('admin.chooseShop')}</option>
            {options.map((s) => (
              <option key={s.id} value={s.id}>{s.name}{s.city ? ` – ${s.city}` : ''}{s.status !== 'active' ? ` (${t('admin.hidden')})` : ''}</option>
            ))}
          </select>
        </fieldset>
        <label>{t('admin.offerTitle')}<input required minLength={2} maxLength={120} dir="auto" placeholder={t('admin.offerTitleHint')} value={form.title} onChange={(e) => set('title', e.target.value)} /></label>
        <label>{t('admin.discountPercent')}<input required type="number" inputMode="numeric" min={1} max={100} step={1} dir="ltr" placeholder="20" value={form.discount_percent} onChange={(e) => set('discount_percent', e.target.value)} /></label>
        <label>{t('admin.offerConditions')}<textarea rows={3} dir="auto" maxLength={1000} value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
        <div className="form__row">
          <label>{t('admin.offerStart')}<input required type="date" value={form.starts_on} onChange={(e) => set('starts_on', e.target.value)} /></label>
          <label>{t('admin.offerEnd')}<input required type="date" min={form.starts_on || undefined} value={form.ends_on} onChange={(e) => set('ends_on', e.target.value)} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />{t('admin.offerActive')}</label>
        <label className="check"><input type="checkbox" checked={form.is_ramadan} onChange={(e) => set('is_ramadan', e.target.checked)} />{t('admin.offerRamadan')}</label>
        <label className="check"><input type="checkbox" checked={form.has_coupon} onChange={(e) => set('has_coupon', e.target.checked)} />{t('admin.offerCoupon')}</label>
        <TranslationsBox value={i18n} onChange={setI18n} fields={[
          { key: 'title', label: t('admin.offerTitle'), text: form.title, max: 120 },
          { key: 'description', label: t('admin.offerConditions'), text: form.description, max: 1000, rows: 3 },
        ]} />
        {msg && <p className="form__msg" role="status">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? t('admin.saving') : id ? t('admin.save') : t('admin.createOffer')}</button>
      </form>
      {id && <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void remove()}>🗑️ {t('admin.deleteOffer')}</button>}
    </section>
  )
}

export default Component
