import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { TranslationsBox } from '../../components/TranslationsBox'
import { adminSaveI18n, hasArabic, type I18nText } from '../../lib/i18nText'
import { AdminGate } from '../../components/AdminGate'
import { Loading } from '../../components/ListState'
import { adminAllListings, adminDeletePost, adminGetPost, adminSavePost, type PostInput } from '../../lib/admin'
import { backArrow, normalizeForSearch } from '../../lib/format'
import { todayBrussels } from '../../lib/offers'
import { addDays } from '../../lib/ramadan'
import type { PostKind } from '../../lib/posts'
import type { Listing } from '../../lib/types'

const empty = (kind: PostKind): PostInput => ({
  kind, title: '', city: '', description: '', employer: '', place: '', time_text: '', link_url: '', listing_id: '',
  starts_on: todayBrussels(), ends_on: kind === 'job' ? addDays(todayBrussels(), 30) : todayBrussels(), is_active: true, is_ramadan: false,
})

export function Component() {
  return <AdminGate><AdminPostEdit /></AdminGate>
}

function AdminPostEdit() {
  const t = useT()
  const lang = useLang()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { id: idParam } = useParams()
  const id = idParam ? Number(idParam) : null
  const newKind: PostKind = params.get('kind') === 'event' ? 'event' : 'job'
  const [form, setForm] = useState<PostInput | null>(id ? null : empty(newKind))
  const [shops, setShops] = useState<Listing[]>([])
  const [shopQ, setShopQ] = useState('')
  const [i18n, setI18n] = useState<I18nText>({})
  const [stored, setStored] = useState<I18nText>({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { adminAllListings().then(setShops).catch(() => undefined) }, [])
  const load = async (pid: number) => {
    const p = await adminGetPost(pid)
    if (!p) { setMsg(t('admin.error', { msg: 'not found' })); return }
    setI18n(p.i18n ?? {})
    setStored(p.i18n ?? {})
    setForm({
      kind: p.kind, title: p.title, city: p.city, description: p.description, employer: p.employer ?? '', place: p.place ?? '',
      time_text: p.time_text ?? '', link_url: p.link_url ?? '', listing_id: p.listing_id ? String(p.listing_id) : '',
      starts_on: p.starts_on, ends_on: p.ends_on, is_active: p.is_active, is_ramadan: p.is_ramadan,
    })
  }
  useEffect(() => {
    if (!id) { setForm(empty(newKind)); setI18n({}); setStored({}); return }
    load(id).catch((e) => setMsg(t('admin.error', { msg: (e as Error).message })))
  }, [id, newKind]) // eslint-disable-line react-hooks/exhaustive-deps

  const options = useMemo(() => {
    const nq = normalizeForSearch(shopQ)
    return shops.filter((s) => String(s.id) === form?.listing_id || !nq || normalizeForSearch(`${s.name} ${s.city ?? ''}`).includes(nq)).slice(0, 300)
  }, [shops, shopQ, form?.listing_id])

  if (!form) return msg ? <div className="card">{msg}</div> : <Loading />
  const set = <K extends keyof PostInput>(k: K, v: PostInput[K]) => setForm({ ...form, [k]: v })
  const job = form.kind === 'job'

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (form.ends_on < form.starts_on) { setMsg(t('admin.badDates')); return }
    if (form.link_url && !/^https:\/\//.test(form.link_url)) { setMsg(t('admin.badLink')); return }
    setBusy(true)
    setMsg(t('admin.saving'))
    try {
      const savedId = await adminSavePost(id, form)
      // The row itself is saved: a problem with the translations must not lead to saving it twice.
      const trError = await adminSaveI18n('post', savedId, i18n, stored).then(() => '', (err: Error) => err.message)
      if (!id) navigate(localePath(lang, `/admin/posts/${savedId}`), { replace: true })
      else if (!trError) await load(savedId)
      setMsg(trError ? t('admin.trError', { msg: trError }) : t('admin.saved'))
    } catch (err) {
      setMsg(t('admin.error', { msg: (err as Error).message }))
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    if (!id || !confirm(t('admin.confirmDeletePost'))) return
    setBusy(true)
    try {
      await adminDeletePost(id)
      navigate(localePath(lang, '/admin/posts'), { replace: true })
    } catch (err) {
      setMsg(t('admin.error', { msg: (err as Error).message }))
      setBusy(false)
    }
  }

  return (
    <section className="stack">
      <Link to={localePath(lang, '/admin/posts')}>{backArrow(lang)} {t('admin.back')}</Link>
      <h1 className="page-title" style={{ marginTop: 0 }} dir="auto">{form.title || t(job ? 'admin.addJob' : 'admin.addEvent')}</h1>
      <form className="card form" onSubmit={(e) => void save(e)}>
        <label>{t(job ? 'admin.jobTitle' : 'admin.eventTitle')}<input required minLength={2} maxLength={140} dir="auto" value={form.title} onChange={(e) => set('title', e.target.value)} /></label>
        {job && <label>{t('admin.employer')}<input maxLength={120} dir="auto" value={form.employer} onChange={(e) => set('employer', e.target.value)} /></label>}
        <label>{t('posts.city')}<input required maxLength={80} dir="auto" value={form.city} onChange={(e) => set('city', e.target.value)} /></label>
        {!job && <label>{t('admin.place')}<input maxLength={200} dir="auto" value={form.place} onChange={(e) => set('place', e.target.value)} /></label>}
        {!job && <label>{t('admin.timeText')}<input maxLength={60} dir="auto" placeholder="19:00" value={form.time_text} onChange={(e) => set('time_text', e.target.value)} /></label>}
        <label>{t(job ? 'admin.jobDetails' : 'admin.eventDetails')}<textarea rows={5} dir="auto" maxLength={3000} value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label>{t('admin.linkUrl')}<input type="url" dir="ltr" maxLength={500} placeholder="https://" value={form.link_url} onChange={(e) => set('link_url', e.target.value)} /></label>
        <fieldset>
          <legend>{t('admin.linkedShop')}</legend>
          <input type="search" dir="auto" placeholder={t('admin.filterShops')} aria-label={t('admin.filterShops')} value={shopQ} onChange={(e) => setShopQ(e.target.value)} />
          <select className="select" value={form.listing_id} onChange={(e) => set('listing_id', e.target.value)} aria-label={t('admin.linkedShop')}>
            <option value="">—</option>
            {options.map((s) => <option key={s.id} value={s.id}>{s.name}{s.city ? ` – ${s.city}` : ''}</option>)}
          </select>
        </fieldset>
        <div className="form__row">
          <label>{t(job ? 'admin.jobFrom' : 'admin.eventFrom')}<input required type="date" value={form.starts_on} onChange={(e) => set('starts_on', e.target.value)} /></label>
          <label>{t(job ? 'admin.jobUntil' : 'admin.eventUntil')}<input required type="date" min={form.starts_on || undefined} value={form.ends_on} onChange={(e) => set('ends_on', e.target.value)} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />{t('admin.postActive')}</label>
        {!job && <label className="check"><input type="checkbox" checked={form.is_ramadan} onChange={(e) => set('is_ramadan', e.target.checked)} />{t('admin.eventRamadan')}</label>}
        <TranslationsBox value={i18n} onChange={setI18n} fields={[
          { key: 'title', label: t(job ? 'admin.jobTitle' : 'admin.eventTitle'), text: form.title, max: 140 },
          { key: 'description', label: t(job ? 'admin.jobDetails' : 'admin.eventDetails'), text: form.description, max: 3000, rows: 5 },
          ...(hasArabic(form.time_text) ? [{ key: 'time_text', label: t('admin.timeText'), text: form.time_text, max: 60 }] : []),
        ]} />
        {msg && <p className="form__msg" role="status">{msg}</p>}
        <button className="btn" disabled={busy}>{busy ? t('admin.saving') : t('admin.save')}</button>
      </form>
      {id && <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => void remove()}>🗑️ {t('admin.deletePost')}</button>}
    </section>
  )
}

export default Component
