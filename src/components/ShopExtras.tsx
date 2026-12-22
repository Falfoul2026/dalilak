import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { formatDay } from '../lib/format'
import { DAY_KEYS, brusselsNow, dayText, hasHours, openNow } from '../lib/hours'
import { publicUrl } from '../lib/native'
import { todayBrussels } from '../lib/offers'
import { countryOfRegion } from '../data/provinces'
import { intlPhone } from '../lib/country'
import { bookingQrText, canBook, submitBooking, waLink } from '../lib/owner'
import { reviewPath } from '../lib/reviews'
import type { Listing } from '../lib/types'

/** «مفتوح الآن / مسكّر الآن», today's hours and the week (set by the shop in its dashboard or by the admin; for every shop that has them). */
export function HoursBox({ l }: { l: Listing }) {
  const t = useT()
  const [week, setWeek] = useState(false)
  if (!hasHours(l.hours) && !l.temp_closed) return null
  const open = l.temp_closed ? false : openNow(l.hours)
  const today = brusselsNow().day
  return (
    <section className="card hours" aria-label={t('hours.title')}>
      <div className="hours__head">
        <span className={`hours__state hours__state--${open ? 'open' : 'closed'}`}>
          {l.temp_closed ? t('hours.tempClosed') : open ? t('hours.openNow') : t('hours.closedNow')}
        </span>
        {hasHours(l.hours) && !l.temp_closed && (
          <span className="muted" dir="ltr">{dayText(l.hours, today) || t('hours.closedToday')}</span>
        )}
      </div>
      {hasHours(l.hours) && (
        <>
          <button type="button" className="btn-link" aria-expanded={week} onClick={() => setWeek(!week)}>{t('hours.week')}</button>
          {week && (
            <dl className="hours__week">
              {DAY_KEYS.map((d) => (
                <div key={d} className={d === today ? 'is-today' : undefined}>
                  <dt>{t(`hours.days.${d}`)}</dt>
                  <dd dir="ltr">{dayText(l.hours!, d) || t('hours.closed')}</dd>
                </div>
              ))}
            </dl>
          )}
        </>
      )}
    </section>
  )
}

/** Table / appointment request. Saved for the shop's dashboard, then the customer sends it on WhatsApp too. */
export function BookingBox({ l }: { l: Listing }) {
  const t = useT()
  const lang = useLang()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', day: todayBrussels(), time: '', people: '2', note: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [code, setCode] = useState<string | null>(null)
  const [qr, setQr] = useState('')
  useEffect(() => {
    if (!code) return
    QRCode.toString(bookingQrText(code), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b5d5b', light: '#ffffff' } })
      .then(setQr).catch(() => setQr(''))
  }, [code])
  if (!canBook(l)) return null
  const table = l.booking_mode === 'table'
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('sending')
    try {
      const r = await submitBooking(l.id, { name: form.name, phone: intlPhone(form.phone, countryOfRegion(l.province)), day: form.day, time: form.time,
        people: table ? Number(form.people) || null : null, note: form.note })
      setCode(r.code)
      setState('done')
    } catch { setState('error') }
  }
  const waText = t(table ? 'booking.waTable' : 'booking.waAppointment', {
    shop: l.name, name: form.name, day: formatDay(form.day, lang), time: form.time, people: form.people,
  }) + (form.note.trim() ? `\n${form.note.trim()}` : '') + (code ? `\n${t('booking.waCode', { code })}` : '')
    + `\n${publicUrl(localePath(lang, `/l/${l.slug}`))}`
  const wa = waLink(l.phone, waText)
  return (
    <section className="card booking">
      {!open ? (
        <button type="button" className="btn btn--block" onClick={() => setOpen(true)}>
          {table ? `🍽️ ${t('booking.table')}` : `📅 ${t('booking.appointment')}`}
        </button>
      ) : state === 'done' ? (
        <div className="stack">
          <p className="booking__ok">✅ {t('booking.saved')}</p>
          {code && (
            <div className="booking-code">
              <b>{t('booking.codeTitle')}</b>
              {qr && <div className="booking-code__qr" dangerouslySetInnerHTML={{ __html: qr }} />}
              <p className="booking-code__code" dir="ltr">{code}</p>
              <p className="muted" style={{ margin: 0 }}>{t('booking.codeHint')}</p>
              <Link className="btn-link" to={localePath(lang, reviewPath(bookingQrText(code)))}>⭐ {t('review.afterVisit')}</Link>
            </div>
          )}
          <p className="muted" style={{ margin: 0 }}>{t('booking.sendWaHint')}</p>
          {wa && <a className="btn btn--whatsapp btn--block" href={wa} target="_blank" rel="noopener">{t('booking.sendWa')}</a>}
        </div>
      ) : (
        <form className="form" onSubmit={(e) => void send(e)}>
          <h2 className="section-title" style={{ margin: 0 }}>{table ? t('booking.table') : t('booking.appointment')}</h2>
          <label>{t('booking.name')}<input required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label>{t('booking.phone')}<input required type="tel" dir="ltr" minLength={6} maxLength={30} autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></label>
          <div className="form__row">
            <label>{t('booking.day')}<input required type="date" min={todayBrussels()} value={form.day} onChange={(e) => set('day', e.target.value)} /></label>
            <label>{t('booking.time')}<input required type="time" value={form.time} onChange={(e) => set('time', e.target.value)} /></label>
          </div>
          {table && <label>{t('booking.people')}<input required type="number" min={1} max={50} value={form.people} onChange={(e) => set('people', e.target.value)} /></label>}
          <label>{t('booking.note')}<textarea maxLength={500} rows={2} dir="auto" value={form.note} onChange={(e) => set('note', e.target.value)} /></label>
          <button className="btn btn--block" disabled={state === 'sending'}>{state === 'sending' ? t('booking.sending') : t('booking.send')}</button>
          {state === 'error' && <p className="form__error">{t('booking.error')}</p>}
          <p className="muted" style={{ margin: 0, fontSize: 12 }}>{t('booking.privacy')}</p>
        </form>
      )}
    </section>
  )
}
