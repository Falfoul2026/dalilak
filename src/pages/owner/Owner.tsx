import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { LANGS, localePath } from '../../i18n/langs'
import { Loading } from '../../components/ListState'
import { formatDay, telHref } from '../../lib/format'
import { DAY_KEYS } from '../../lib/hours'
import { todayBrussels } from '../../lib/offers'
import { euro } from '../../lib/fees'
import {
  ownerCheckin, ownerError, ownerGet, ownerKey, ownerRedeem, ownerSave, ownerSaveOffer, ownerSetBooking, setOwnerKey, waLink,
  type BookingStatus, type CheckinResult, type OwnerData, type OwnerInfo, type OwnerOfferInput, type RedeemResult,
} from '../../lib/owner'
import { isSupabaseConfigured } from '../../lib/supabase'
import type { DayKey, Hours } from '../../lib/types'

/** «لوحة المحل»: private page for subscribed shops, opened from the link Yousef sends (#k=…). No account. */
export function Component() {
  const t = useT()
  const [key, setKey] = useState<string | null>(null)
  const [data, setData] = useState<OwnerData | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'no_access' | 'not_subscribed' | 'error' | 'nokey'>('loading')

  // The key comes once in the link, then stays in this browser only; it is removed from the address bar.
  useEffect(() => {
    const m = /[#&]k=([a-f0-9]{64})/.exec(window.location.hash)
    if (m) {
      setOwnerKey(m[1])
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    }
    const k = ownerKey()
    setKey(k)
    if (!k) setState('nokey')
  }, [])

  const load = useCallback(async () => {
    if (!key || !isSupabaseConfigured) return
    try { setData(await ownerGet(key)); setState('ok') } catch (e) { setState(ownerError(e)) }
  }, [key])
  useEffect(() => { void load() }, [load])

  const logout = () => { setOwnerKey(null); setKey(null); setData(null); setState('nokey') }

  return (
    <section className="stack owner">
      <Head><title>{`${t('owner.title')} | ${t('app.name')}`}</title><meta name="robots" content="noindex" /></Head>
      <h1 className="page-title">🏪 {t('owner.title')}</h1>
      {state === 'loading' && <Loading />}
      {state === 'nokey' && <p className="card">{t('owner.noKey')}</p>}
      {state === 'no_access' && <p className="card form__error">{t('owner.noAccess')}</p>}
      {state === 'not_subscribed' && <p className="card form__error">{t('owner.notSubscribed')}</p>}
      {state === 'error' && <p className="card form__error">{t('owner.error')}</p>}
      {state === 'ok' && data && key && <Dashboard k={key} data={data} reload={load} />}
      {key && <button type="button" className="btn-link" onClick={logout}>{t('owner.logout')}</button>}
    </section>
  )
}

function Dashboard({ k, data, reload }: { k: string; data: OwnerData; reload: () => Promise<void> }) {
  const t = useT()
  const lang = useLang()
  const l = data.listing
  const upcoming = data.bookings.filter((b) => b.day >= todayBrussels() && b.status !== 'cancelled' && b.status !== 'done')
  const newCount = upcoming.filter((b) => b.status === 'new').length
  return (
    <>
      <div className="card owner__shop">
        <b dir="auto">{l.name}</b>
        <Link to={localePath(lang, `/l/${l.slug}`)}>{t('owner.viewPage')}</Link>
        {l.premium_until && <span className="muted">{t('owner.until', { date: formatDay(l.premium_until.slice(0, 10), lang) })}</span>}
      </div>
      <nav className="owner__tabs" aria-label={t('owner.title')}>
        <a href="#bookings">📅 {t('owner.bookings')}{newCount > 0 && <span className="owner__count">{newCount}</span>}</a>
        <a href="#scan">📷 {t('owner.scanTab')}</a>
        <a href="#offers">🏷️ {t('owner.offers')}</a>
        <a href="#info">✏️ {t('owner.info')}</a>
      </nav>
      <ClosedSwitch k={k} data={data} reload={reload} />
      <Bookings k={k} data={data} reload={reload} />
      <ScanBox k={k} data={data} reload={reload} />
      <Offers k={k} data={data} reload={reload} />
      <InfoForm k={k} data={data} reload={reload} />
    </>
  )
}

type P = { k: string; data: OwnerData; reload: () => Promise<void> }
const infoOf = (l: OwnerData['listing']): OwnerInfo => ({
  phone: l.phone ?? '', website: l.website ?? '', description: l.description ?? {}, offer_text: l.offer_text ?? {},
  hours: l.hours ?? {}, temp_closed: l.temp_closed, booking_mode: l.booking_mode,
})

function ClosedSwitch({ k, data, reload }: P) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const closed = data.listing.temp_closed
  const toggle = async () => {
    setBusy(true)
    try { await ownerSave(k, { ...infoOf(data.listing), temp_closed: !closed }); await reload() } finally { setBusy(false) }
  }
  return (
    <section className={`card owner__closed${closed ? ' is-closed' : ''}`}>
      <div>
        <b>{closed ? t('hours.tempClosed') : t('owner.openNormally')}</b>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('owner.closedHint')}</p>
      </div>
      <button type="button" className={`btn${closed ? '' : ' btn--ghost'}`} disabled={busy} onClick={() => void toggle()}>
        {closed ? t('owner.reopen') : t('owner.closeNow')}
      </button>
    </section>
  )
}

function Bookings({ k, data, reload }: P) {
  const t = useT()
  const lang = useLang()
  const [busy, setBusy] = useState(0)
  const set = async (id: number, s: BookingStatus) => {
    setBusy(id)
    try { await ownerSetBooking(k, id, s); await reload() } finally { setBusy(0) }
  }
  const list = [...data.bookings].sort((a, b) => (a.day + a.time_text).localeCompare(b.day + b.time_text))
  const active = list.filter((b) => b.day >= todayBrussels())
  const past = list.filter((b) => b.day < todayBrussels()).reverse().slice(0, 20)
  const row = (b: OwnerData['bookings'][number]) => {
    const msg = t(b.status === 'cancelled' ? 'owner.waCancelled' : 'owner.waConfirmed', { name: b.name, shop: data.listing.name, day: formatDay(b.day, lang), time: b.time_text })
    const wa = waLink(b.phone, msg)
    return (
      <li key={b.id} className={`owner-booking owner-booking--${b.status}`}>
        <div className="owner-booking__when"><b>{formatDay(b.day, lang)}</b> <span dir="ltr">{b.time_text}</span></div>
        <div dir="auto"><b>{b.name}</b>{b.people ? ` · ${t('owner.people', { n: b.people })}` : ''}</div>
        {b.note && <div className="muted" dir="auto">{b.note}</div>}
        <div className="owner-booking__status">
          {b.checked_in_at ? <span className="owner__arrived">{t('owner.arrived', { n: b.checked_in_people ?? b.people ?? 1 })}</span> : t(`owner.status.${b.status}`)}
          {b.checkin_code && <span className="muted"> · <bdi dir="ltr">{b.checkin_code}</bdi></span>}
        </div>
        <div className="owner-booking__actions">
          <a href={telHref(b.phone)} dir="ltr">{b.phone}</a>
          {wa && <a href={wa} target="_blank" rel="noopener">WhatsApp</a>}
          {b.status === 'new' && <button type="button" className="btn" disabled={busy === b.id} onClick={() => void set(b.id, 'confirmed')}>✓ {t('owner.confirm')}</button>}
          {(b.status === 'new' || b.status === 'confirmed') && <button type="button" className="btn btn--ghost" disabled={busy === b.id} onClick={() => void set(b.id, 'cancelled')}>✗ {t('owner.cancel')}</button>}
          {b.status === 'confirmed' && <button type="button" className="btn btn--ghost" disabled={busy === b.id} onClick={() => void set(b.id, 'done')}>{t('owner.done')}</button>}
        </div>
      </li>
    )
  }
  return (
    <section id="bookings" className="card stack">
      <h2 className="section-title" style={{ margin: 0 }}>📅 {t('owner.bookings')}</h2>
      {data.listing.booking_mode === 'off' && <p className="muted" style={{ margin: 0 }}>{t('owner.bookingOffHint')}</p>}
      {data.booking_fee && data.listing.booking_mode !== 'off' && (
        <p className="owner__fee" style={{ margin: 0 }}>{t('owner.monthFee', { people: data.booking_fee.month_people,
          fee: euro(Number(data.booking_fee.per_person), lang), total: euro(Number(data.booking_fee.month_total), lang) })}</p>
      )}
      {active.length === 0 ? <p className="muted" style={{ margin: 0 }}>{t('owner.noBookings')}</p> : <ul className="owner-bookings">{active.map(row)}</ul>}
      {past.length > 0 && <details><summary>{t('owner.pastBookings')}</summary><ul className="owner-bookings">{past.map(row)}</ul></details>}
    </section>
  )
}

type ScanRes = { kind: 'booking'; r: CheckinResult; name?: string; people?: number } | { kind: 'coupon'; r: RedeemResult } | { kind: 'error' }

/** One box for both codes the customer shows: a booking (check-in, counts for the booking fee) or an offer coupon.
 *  The QR says which one it is; a typed code needs the choice below. Uses the camera where the browser can read QR codes. */
function ScanBox({ k, data, reload }: P) {
  const t = useT()
  const withCoupon = data.offers.filter((o) => o.has_coupon && o.is_active)
  const bookingsOn = data.listing.booking_mode !== 'off' || data.bookings.length > 0
  const [mode, setMode] = useState<'booking' | 'coupon'>(bookingsOn ? 'booking' : 'coupon')
  const [offer, setOffer] = useState<number>(withCoupon[0]?.id ?? 0)
  const [code, setCode] = useState('')
  const [people, setPeople] = useState('')
  const [res, setRes] = useState<ScanRes | null>(null)
  const [scanning, setScanning] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const canScan = typeof window !== 'undefined' && 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia

  const handle = async (raw: string, how: 'booking' | 'coupon' = mode, offerId = offer) => {
    const text = raw.trim().toUpperCase()
    const coupon = /^DALILAK-(\d+)-([A-Z0-9]{6})$/.exec(text)
    try {
      if (coupon) {
        setRes({ kind: 'coupon', r: await ownerRedeem(k, Number(coupon[1]), coupon[2]) })
      } else if (text.startsWith('DALILAK-B-') || how === 'booking') {
        const r = await ownerCheckin(k, text, people ? Number(people) : null)
        setRes({ kind: 'booking', r: r.result, name: r.booking?.name, people: r.booking?.checked_in_people ?? r.booking?.people ?? undefined })
      } else {
        setRes({ kind: 'coupon', r: await ownerRedeem(k, offerId || withCoupon[0]?.id || 0, text) })
      }
      setCode(''); setPeople('')
      await reload()
    } catch { setRes({ kind: 'error' }) }
  }

  // Camera: read QR codes with the browser's BarcodeDetector (Chrome on Android); stops after the first code.
  useEffect(() => {
    if (!scanning) return
    let stream: MediaStream | null = null
    let stop = false
    const Detector = (window as unknown as { BarcodeDetector: new (o: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector
    const detector = new Detector({ formats: ['qr_code'] })
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (!video.current || stop) return
        video.current.srcObject = stream
        await video.current.play()
        while (!stop) {
          const found = await detector.detect(video.current).catch(() => [])
          if (found[0]?.rawValue) { stop = true; setScanning(false); await handle(found[0].rawValue); break }
          await new Promise((r) => setTimeout(r, 300))
        }
      } catch { setScanning(false); setRes({ kind: 'error' }) }
    })()
    return () => { stop = true; stream?.getTracks().forEach((tr) => tr.stop()) }
  }, [scanning]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e: React.FormEvent) => { e.preventDefault(); void handle(code) }
  const msg = !res ? null
    : res.kind === 'error' ? { ok: false, text: t('owner.error') }
    : res.kind === 'coupon' ? { ok: res.r === 'ok', text: t(`owner.redeem.${res.r}`) }
    : { ok: res.r === 'ok', text: res.r === 'ok' ? t('owner.checkinOk', { name: res.name ?? '', n: res.people ?? 1 }) : t(`owner.checkinRes.${res.r}`) }
  return (
    <section id="scan" className="card">
      <form className="form" onSubmit={submit}>
        <h2 className="section-title" style={{ margin: 0 }}>📷 {t('owner.scanTitle')}</h2>
        <p className="muted" style={{ margin: 0 }}>{t('owner.scanHint')}</p>
        {canScan && !scanning && <button type="button" className="btn btn--block" onClick={() => { setRes(null); setScanning(true) }}>📷 {t('owner.scanCamera')}</button>}
        {scanning && (
          <>
            <video ref={video} className="scan-video" muted playsInline />
            <button type="button" className="btn btn--ghost btn--block" onClick={() => setScanning(false)}>{t('owner.scanStop')}</button>
          </>
        )}
        <div className="segmented" role="radiogroup" aria-label={t('owner.codeType')}>
          <button type="button" aria-pressed={mode === 'booking'} className={mode === 'booking' ? 'is-active' : ''} onClick={() => setMode('booking')}>📅 {t('owner.codeBooking')}</button>
          <button type="button" aria-pressed={mode === 'coupon'} className={mode === 'coupon' ? 'is-active' : ''} onClick={() => setMode('coupon')}>🎟️ {t('owner.codeCoupon')}</button>
        </div>
        {mode === 'coupon' && withCoupon.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('owner.noCouponOffers')}</p>}
        {mode === 'coupon' && withCoupon.length > 1 && (
          <select className="select" value={offer} onChange={(e) => setOffer(Number(e.target.value))}>
            {withCoupon.map((o) => <option key={o.id} value={o.id}>{o.title} (-{o.discount_percent}%)</option>)}
          </select>
        )}
        <input className="owner__code" required dir="ltr" maxLength={24} placeholder="AB12CD" autoCapitalize="characters" value={code}
          aria-label={t('owner.codeLabel')} onChange={(e) => { setCode(e.target.value.toUpperCase()); setRes(null) }} />
        {mode === 'booking' && (
          <label>{t('owner.peopleArrived')}<input type="number" min={1} max={50} inputMode="numeric" value={people} placeholder="—" onChange={(e) => setPeople(e.target.value)} /></label>
        )}
        <button className="btn btn--block" disabled={mode === 'coupon' && withCoupon.length === 0}>{mode === 'booking' ? t('owner.checkinBtn') : t('owner.couponCheck')}</button>
        {msg && <p className={msg.ok ? 'owner__ok' : 'form__error'} role="status">{msg.text}</p>}
      </form>
    </section>
  )
}

const emptyOffer = (): OwnerOfferInput => ({ title: '', discount_percent: 10, description: '', starts_on: todayBrussels(), ends_on: '', is_active: true, has_coupon: true })

function Offers({ k, data, reload }: P) {
  const t = useT()
  const lang = useLang()
  const [form, setForm] = useState<OwnerOfferInput | null>(null)
  const [editId, setEditId] = useState<number | null>(null)
  const [err, setErr] = useState(false)
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    setErr(false)
    try { await ownerSaveOffer(k, editId, form); setForm(null); setEditId(null); await reload() } catch { setErr(true) }
  }
  const set = <K extends keyof OwnerOfferInput>(key: K, v: OwnerOfferInput[K]) => setForm((f) => (f ? { ...f, [key]: v } : f))
  return (
    <section id="offers" className="card stack">
      <h2 className="section-title" style={{ margin: 0 }}>🏷️ {t('owner.offers')}</h2>
      {data.offers.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('owner.noOffers')}</p>}
      <ul className="owner-offers">
        {data.offers.map((o) => (
          <li key={o.id}>
            <div><b dir="ltr">-{o.discount_percent}%</b> <span dir="auto">{o.title}</span></div>
            <div className="muted">{formatDay(o.starts_on, lang)} – {formatDay(o.ends_on, lang)}{!o.is_active && ` · ${t('owner.offerOff')}`}
              {o.has_coupon && ` · 🎟️ ${t('owner.redeemed', { n: o.redeemed })}`}</div>
            <button type="button" className="btn-link" onClick={() => { setEditId(o.id); setForm({ title: o.title, discount_percent: o.discount_percent, description: o.description ?? '', starts_on: o.starts_on, ends_on: o.ends_on, is_active: o.is_active, has_coupon: o.has_coupon }) }}>{t('owner.edit')}</button>
          </li>
        ))}
      </ul>
      {!form ? (
        <button type="button" className="btn btn--ghost" onClick={() => { setEditId(null); setForm(emptyOffer()) }}>+ {t('owner.newOffer')}</button>
      ) : (
        <form className="form" onSubmit={(e) => void save(e)}>
          <label>{t('owner.offerTitle')}<input required minLength={2} maxLength={120} dir="auto" value={form.title} onChange={(e) => set('title', e.target.value)} /></label>
          <label>{t('owner.offerPercent')}<input required type="number" min={1} max={100} value={form.discount_percent} onChange={(e) => set('discount_percent', Number(e.target.value))} /></label>
          <label>{t('owner.offerDesc')}<textarea maxLength={1000} rows={2} dir="auto" value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
          <div className="form__row">
            <label>{t('owner.from')}<input required type="date" value={form.starts_on} onChange={(e) => set('starts_on', e.target.value)} /></label>
            <label>{t('owner.to')}<input required type="date" min={form.starts_on} value={form.ends_on} onChange={(e) => set('ends_on', e.target.value)} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={form.has_coupon} onChange={(e) => set('has_coupon', e.target.checked)} />{t('owner.offerCoupon')}</label>
          <label className="check"><input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />{t('owner.offerActive')}</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn">{t('owner.save')}</button>
            <button type="button" className="btn btn--ghost" onClick={() => { setForm(null); setEditId(null) }}>{t('owner.cancelEdit')}</button>
          </div>
          {err && <p className="form__error">{t('owner.error')}</p>}
        </form>
      )}
    </section>
  )
}

function HoursEditor({ value, onChange }: { value: Hours; onChange: (h: Hours) => void }) {
  const t = useT()
  const setDay = (d: DayKey, r: [string, string][] | undefined) => {
    const next = { ...value }
    if (r && r.length) next[d] = r
    else delete next[d]
    onChange(next)
  }
  return (
    <div className="hours-edit">
      {DAY_KEYS.map((d) => {
        const r = value[d]?.[0]
        return (
          <div key={d} className="hours-edit__row">
            <label className="check"><input type="checkbox" checked={Boolean(r)} onChange={(e) => setDay(d, e.target.checked ? [['09:00', '18:00']] : undefined)} />{t(`hours.days.${d}`)}</label>
            {r ? (
              <span dir="ltr" className="hours-edit__times">
                <input type="time" required value={r[0]} onChange={(e) => setDay(d, [[e.target.value, r[1]]])} />
                –
                <input type="time" required value={r[1]} onChange={(e) => setDay(d, [[r[0], e.target.value]])} />
              </span>
            ) : <span className="muted">{t('hours.closed')}</span>}
          </div>
        )
      })}
    </div>
  )
}

function InfoForm({ k, data, reload }: P) {
  const t = useT()
  const lang = useLang()
  const [f, setF] = useState<OwnerInfo>(() => infoOf(data.listing))
  const [msg, setMsg] = useState<'' | 'saved' | 'error'>('')
  const set = <K extends keyof OwnerInfo>(key: K, v: OwnerInfo[K]) => { setF((x) => ({ ...x, [key]: v })); setMsg('') }
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    try { await ownerSave(k, f); setMsg('saved'); await reload() } catch { setMsg('error') }
  }
  return (
    <section id="info" className="card">
      <form className="form" onSubmit={(e) => void save(e)}>
        <h2 className="section-title" style={{ margin: 0 }}>✏️ {t('owner.info')}</h2>
        <label>{t('listing.phone')}<input type="tel" dir="ltr" maxLength={30} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label>
        <label>{t('listing.website')}<input type="url" dir="ltr" maxLength={300} placeholder="https://" value={f.website} onChange={(e) => set('website', e.target.value)} /></label>
        <fieldset className="owner__fieldset">
          <legend>{t('hours.title')}</legend>
          <HoursEditor value={f.hours} onChange={(h) => set('hours', h)} />
        </fieldset>
        <label>{t('owner.bookingMode')}
          <select className="select" value={f.booking_mode} onChange={(e) => set('booking_mode', e.target.value as OwnerInfo['booking_mode'])}>
            <option value="off">{t('owner.bookingOff')}</option>
            <option value="table">{t('owner.bookingTable')}</option>
            <option value="appointment">{t('owner.bookingAppointment')}</option>
          </select>
        </label>
        {f.booking_mode !== 'off' && (
          <div className="fee-live" style={{ fontWeight: 400 }}>
            <b>{t('owner.bookingTermsTitle')}</b>
            <p style={{ margin: '4px 0' }}>{t('owner.bookingTerms', { fee: euro(Number(data.booking_fee?.per_person ?? 1), lang) })}</p>
            {data.listing.booking_terms_accepted_at
              ? <p className="muted" style={{ margin: 0, fontSize: 13 }}>✓ {t('owner.bookingTermsAccepted', { date: formatDay(data.listing.booking_terms_accepted_at.slice(0, 10), lang) })}</p>
              : <label className="check check--terms"><input type="checkbox" required checked={!!f.accept_booking_terms}
                  onChange={(e) => set('accept_booking_terms', e.target.checked)} /> {t('owner.acceptBookingTerms')} *</label>}
          </div>
        )}
        <fieldset className="owner__fieldset">
          <legend>{t('owner.about')}</legend>
          {LANGS.map((lg) => (
            <label key={lg}>{t(`owner.inLang.${lg}`)}<textarea rows={3} maxLength={1400} dir={lg === 'ar' ? 'rtl' : 'ltr'} value={f.description[lg] ?? ''}
              onChange={(e) => set('description', { ...f.description, [lg]: e.target.value })} /></label>
          ))}
        </fieldset>
        <fieldset className="owner__fieldset">
          <legend>{t('listing.offer')}</legend>
          {LANGS.map((lg) => (
            <label key={lg}>{t(`owner.inLang.${lg}`)}<input maxLength={250} dir={lg === 'ar' ? 'rtl' : 'ltr'} value={f.offer_text[lg] ?? ''}
              onChange={(e) => set('offer_text', { ...f.offer_text, [lg]: e.target.value })} /></label>
          ))}
        </fieldset>
        <button className="btn btn--block">{t('owner.save')}</button>
        {msg === 'saved' && <p className="owner__ok">✅ {t('owner.saved')}</p>}
        {msg === 'error' && <p className="form__error">{t('owner.error')}</p>}
      </form>
    </section>
  )
}

export default Component
