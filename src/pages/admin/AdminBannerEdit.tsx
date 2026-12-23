import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { TranslationsBox } from '../../components/TranslationsBox'
import { adminSaveI18n, type I18nText } from '../../lib/i18nText'
import { AdminGate } from '../../components/AdminGate'
import { Loading } from '../../components/ListState'
import { adminAllListings, adminGetBanner, adminSaveBanner, adminUploadBannerImage, bannerState, nextBannerSortOrder, type BannerInput } from '../../lib/admin'
import { BannerStrip } from '../../components/BannerStrip'
import { buildWhatsappUrl, parseWhatsappUrl, shopLink, shopSlugFromLink, type Banner } from '../../lib/banners'
import type { Listing } from '../../lib/types'
import { backArrow } from '../../lib/format'

type LinkKind = 'none' | 'shop' | 'url' | 'whatsapp'

const EMPTY: BannerInput = { title: '', link_url: '', starts_on: '', ends_on: '', is_visible: true, sort_order: '', advertiser_name: '', price_paid: '', notes: '' }

export function Component() {
  return <AdminGate><AdminBannerEdit /></AdminGate>
}

function AdminBannerEdit() {
  const t = useT()
  const lang = useLang()
  const navigate = useNavigate()
  const { id: idParam } = useParams()
  const id = idParam ? Number(idParam) : null
  const [banner, setBanner] = useState<Banner | null>(null)
  const [form, setForm] = useState<BannerInput | null>(id ? null : EMPTY)
  const [kind, setKind] = useState<LinkKind>('none')
  const [wa, setWa] = useState({ number: '', message: '' })
  const [shop, setShop] = useState('')
  const [shops, setShops] = useState<Listing[]>([])
  useEffect(() => { adminAllListings().then((l) => setShops(l.filter((x) => x.status === 'active'))).catch(() => setShops([])) }, [])
  const [i18n, setI18n] = useState<I18nText>({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const load = async (bid: number) => {
    const r = await adminGetBanner(bid)
    if (!r) { setMsg(t('admin.error', { msg: 'not found' })); return }
    setBanner(r.banner)
    setI18n(r.banner.i18n ?? {})
    const w = parseWhatsappUrl(r.banner.link_url)
    const slug = shopSlugFromLink(r.banner.link_url)
    setKind(slug ? 'shop' : w ? 'whatsapp' : r.banner.link_url ? 'url' : 'none')
    setWa(w ?? { number: '', message: '' })
    setShop(slug ?? '')
    setForm({
      title: r.banner.title, link_url: w || slug ? '' : r.banner.link_url ?? '', starts_on: r.banner.starts_on ?? '', ends_on: r.banner.ends_on ?? '',
      is_visible: r.banner.is_visible, sort_order: String(r.banner.sort_order || ''),
      advertiser_name: r.priv?.advertiser_name ?? '', price_paid: r.priv?.price_paid ?? '', notes: r.priv?.notes ?? '',
    })
  }
  useEffect(() => {
    if (!id) { setBanner(null); setForm(EMPTY); setI18n({}); setKind('none'); return }
    load(id).catch((e) => setMsg(t('admin.error', { msg: (e as Error).message })))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!form) return msg ? <div className="card">{msg}</div> : <Loading />
  const set = <K extends keyof BannerInput>(k: K, v: BannerInput[K]) => setForm({ ...form, [k]: v })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const link = kind === 'none' ? '' : kind === 'shop' ? (shop ? shopLink(shop) : '') : kind === 'whatsapp' ? (wa.number.replace(/\D/g, '') ? buildWhatsappUrl(wa.number, wa.message) : '') : form.link_url.trim()
    if (link && !/^https:\/\//i.test(link)) { setMsg(t('admin.badUrl')); return }
    setBusy(true)
    setMsg(t('admin.saving'))
    try {
      // A new banner goes above all others: place 1 on Home (older ones move down).
      const sort_order = id ? form.sort_order : String(await nextBannerSortOrder())
      const savedId = await adminSaveBanner(id, { ...form, link_url: link, sort_order })
      // The row itself is saved: a problem with the translations must not lead to saving it twice.
      const trError = await adminSaveI18n('banner', savedId, i18n, banner?.i18n).then(() => '', (err: Error) => err.message)
      if (!id) navigate(localePath(lang, `/admin/banners/${savedId}`), { replace: true })
      else if (!trError) await load(savedId)
      setMsg(trError ? t('admin.trError', { msg: trError }) : t('admin.saved'))
    } catch (err) {
      setMsg(t('admin.error', { msg: (err as Error).message }))
    } finally {
      setBusy(false)
    }
  }

  const upload = async (files: FileList | null) => {
    if (!id || !files?.length) return
    setBusy(true)
    setMsg(t('admin.uploading'))
    try {
      await adminUploadBannerImage(id, files[0])
      await load(id)
      setMsg(t('admin.saved'))
    } catch (err) {
      setMsg(t('admin.error', { msg: (err as Error).message }))
    } finally {
      setBusy(false)
      if (file.current) file.current.value = ''
    }
  }

  const st = banner ? bannerState(banner) : null
  return (
    <section className="stack">
      <Link to={localePath(lang, '/admin/banners')}>{backArrow(lang)} {t('admin.back')}</Link>
      <h1 className="page-title" style={{ marginTop: 0 }} dir="auto">{id ? banner?.title ?? t('admin.editBanner') : t('admin.newBanner')}</h1>
      {st && <p style={{ margin: 0 }}><span className={`badge ${st === 'running' ? 'badge--verified' : 'badge--verify'}`}>{t(`admin.st${{ running: 'Running', scheduled: 'Scheduled', expired: 'Expired', hidden: 'Hidden', noimage: 'NoImage' }[st]}`)}</span></p>}

      {id && (
        <section className="card stack">
          <h2 className="section-title">{t('admin.bannerImage')}</h2>
          <p className="muted" style={{ margin: 0 }}>{t('admin.bannerImageHint')}</p>
          {banner?.image_path && (
            <>
              <p style={{ margin: 0, fontWeight: 700 }}>{t('admin.bannerPreview')}:</p>
              <BannerStrip items={[{ ...banner, title: form.title, link_url: null }]} />
            </>
          )}
          <label className={`btn btn--ghost upload-btn${busy ? ' upload--busy' : ''}`}>
            <input ref={file} type="file" accept="image/*" disabled={busy} onChange={(e) => void upload(e.target.files)} />
            {banner?.image_path ? t('admin.replaceImage') : t('admin.uploadImage')}
          </label>
        </section>
      )}

      <form className="card form" onSubmit={(e) => void save(e)}>
        <label>{t('admin.bannerTitle')}<input required minLength={2} maxLength={120} dir="auto" value={form.title} onChange={(e) => set('title', e.target.value)} />
          <small className="muted">{t('admin.bannerTitleHint')}</small></label>
        <fieldset>
          <legend>{t('admin.link')}</legend>
          <div className="segmented">
            {(['none', 'shop', 'url', 'whatsapp'] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {t(k === 'none' ? 'admin.linkNone' : k === 'shop' ? 'admin.linkShop' : k === 'url' ? 'admin.linkUrl' : 'admin.linkWhatsapp')}
              </button>
            ))}
          </div>
          {kind === 'shop' && (
            <label>{t('admin.linkShopPick')}
              <select required value={shop} onChange={(e) => setShop(e.target.value)}>
                <option value="">—</option>
                {shops.map((l) => <option key={l.id} value={l.slug}>{l.name}{l.city ? ` – ${l.city}` : ''}</option>)}
              </select>
              <small className="muted">{t('admin.linkShopHint')}</small>
            </label>
          )}
          {kind === 'url' && <label>{t('admin.url')}<input type="url" dir="ltr" placeholder="https://" value={form.link_url} onChange={(e) => set('link_url', e.target.value)} /></label>}
          {kind === 'whatsapp' && (
            <>
              <label>{t('admin.waNumber')}<input type="tel" dir="ltr" value={wa.number} onChange={(e) => setWa({ ...wa, number: e.target.value })} /></label>
              <label>{t('admin.waMessage')}<input dir="auto" maxLength={300} value={wa.message} onChange={(e) => setWa({ ...wa, message: e.target.value })} /></label>
            </>
          )}
        </fieldset>
        <div className="form__row">
          <label>{t('admin.startsOn')}<input type="date" value={form.starts_on} onChange={(e) => set('starts_on', e.target.value)} /></label>
          <label>{t('admin.endsOn')}<input type="date" min={form.starts_on || undefined} value={form.ends_on} onChange={(e) => set('ends_on', e.target.value)} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={form.is_visible} onChange={(e) => set('is_visible', e.target.checked)} />{t('admin.shown')}</label>
        <fieldset className="private-box">
          <legend>🔒 {t('admin.private')}</legend>
          <div className="form__row">
            <label>{t('admin.advertiser')}<input maxLength={120} dir="auto" value={form.advertiser_name} onChange={(e) => set('advertiser_name', e.target.value)} /></label>
            <label>{t('admin.pricePaid')}<input maxLength={100} dir="auto" placeholder="150 €" value={form.price_paid} onChange={(e) => set('price_paid', e.target.value)} /></label>
          </div>
          <label>{t('admin.notes')}<textarea rows={3} dir="auto" maxLength={2000} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></label>
        </fieldset>
        <TranslationsBox value={i18n} onChange={setI18n} fields={[{ key: 'title', label: t('admin.bannerTitle'), text: form.title, max: 120 }]} />
        {msg && <p className="form__msg" role="status">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? t('admin.saving') : id ? t('admin.save') : t('admin.createBanner')}</button>
      </form>
      {!id && <p className="muted">{t('admin.saveFirst')}</p>}
    </section>
  )
}

export default Component
