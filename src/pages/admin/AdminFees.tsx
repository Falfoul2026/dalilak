import { useEffect, useState, type FormEvent } from 'react'
import { useLang, useT } from '../../i18n'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { Loading } from '../../components/ListState'
import { adminBookingInvoice, adminSaveMarketSettings, type BookingInvoiceRow } from '../../lib/admin'
import { euro, fetchMarketSettings, type MarketSettings } from '../../lib/fees'
import { waLink } from '../../lib/owner'
import { todayBrussels } from '../../lib/offers'

export function Component() {
  return <AdminGate><AdminFees /></AdminGate>
}

/** Fees: the price list for Buy & Sell / housing ads and the per-person booking fee, and the monthly
 *  booking invoices (bookings that arrived or were marked done). No payment in the app: Yousef invoices. */
function AdminFees() {
  return (
    <section className="stack">
      <AdminTabs active="fees" />
      <BookingInvoices />
      <FeeSettings />
    </section>
  )
}

const FIELDS: (keyof MarketSettings)[] = ['free_below', 'low_fee', 'mid_from', 'mid_fee', 'high_from', 'high_fee', 'featured_fee', 'featured_days', 'ad_video_fee', 'ad_week1_fee', 'ad_week2_fee', 'ad_week4_fee', 'ad_bundle_fee', 'sub_month_fee', 'sub_3month_fee', 'bruno_pick_fee', 'booking_fee_per_person', 'terms_version']

function FeeSettings() {
  const t = useT()
  const [f, setF] = useState<Record<string, string> | null>(null)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    void fetchMarketSettings().then((s) => setF(Object.fromEntries(FIELDS.map((k) => [k, String(s[k])]))))
  }, [])
  if (!f) return <Loading />
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(t('admin.saving'))
    try { await adminSaveMarketSettings(f); setMsg(t('admin.saved')) } catch (err) { setMsg(t('admin.error', { msg: (err as Error).message })) }
  }
  return (
    <form className="card form" onSubmit={(e) => void save(e)}>
      <h2 className="section-title" style={{ margin: 0 }}>💶 {t('admin.feesTitle')}</h2>
      <div className="form__row">
        {FIELDS.map((k) => (
          <label key={k}>{t(`admin.fee_${k}`)}
            <input dir="ltr" inputMode={k === 'terms_version' ? undefined : 'decimal'} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('admin.feesHint')}</p>
      {msg && <p className="form__msg" role="status">{msg}</p>}
      <button className="btn">{t('admin.save')}</button>
    </form>
  )
}

const monthStart = (d: string) => d.slice(0, 7) + '-01'

function BookingInvoices() {
  const t = useT()
  const lang = useLang()
  const [month, setMonth] = useState(() => todayBrussels().slice(0, 7))
  const [rows, setRows] = useState<BookingInvoiceRow[] | null>(null)
  const [fee, setFee] = useState(1)
  const [err, setErr] = useState('')
  useEffect(() => {
    setRows(null); setErr('')
    void fetchMarketSettings().then((s) => setFee(s.booking_fee_per_person))
    adminBookingInvoice(monthStart(month + '-01')).then(setRows).catch((e) => { setErr((e as Error).message); setRows([]) })
  }, [month])
  const monthName = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { month: 'long', year: 'numeric' }).format(new Date(month + '-15'))
  const total = (rows ?? []).reduce((n, r) => n + r.amount, 0)
  return (
    <section className="card stack">
      <h2 className="section-title" style={{ margin: 0 }}>🧾 {t('admin.bookingInvoices')}</h2>
      <label>{t('admin.month')}<input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>
      {err && <p className="form__error">{t('admin.error', { msg: err })}</p>}
      {rows === null ? <Loading /> : rows.length === 0 ? <p className="muted" style={{ margin: 0 }}>{t('admin.invNone')}</p> : (
        <table className="inv-table">
          <thead><tr><th>{t('admin.invShop')}</th><th className="num">{t('admin.invPeople')}</th><th className="num">{t('admin.invAmount')}</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => {
              const wa = r.amount > 0 ? waLink(r.phone, t('admin.invText', { name: r.name, month: monthName, people: r.people, fee: euro(fee, lang), total: euro(r.amount, lang) })) : null
              return (
                <tr key={r.listing_id}>
                  <td dir="auto">{r.name}{r.unchecked > 0 && <div className="muted" style={{ fontSize: 12 }}>⚠️ {t('admin.invUnchecked', { n: r.unchecked })}</div>}</td>
                  <td className="num">{r.people}</td>
                  <td className="num"><b>{euro(r.amount, lang)}</b></td>
                  <td>{wa && <a href={wa} target="_blank" rel="noopener">WhatsApp</a>}</td>
                </tr>
              )
            })}
            <tr><td><b>{t('admin.invTotal')}</b></td><td /><td className="num"><b>{euro(total, lang)}</b></td><td /></tr>
          </tbody>
        </table>
      )}
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('admin.invHint')}</p>
    </section>
  )
}

export default Component
