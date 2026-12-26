import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { AdminGate } from '../../components/AdminGate'
import { Loading } from '../../components/ListState'
import { adminGetListing } from '../../lib/admin'
import { backArrow } from '../../lib/format'
import { publicUrl } from '../../lib/native'
import type { Listing } from '../../lib/types'

export function Component() {
  return <AdminGate><AdminPoster /></AdminGate>
}

/** Printable A5/A4 poster for a shop's window or counter: «لاقونا على «شو هون» with a QR code to its page. */
function AdminPoster() {
  const t = useT()
  const lang = useLang()
  const { id } = useParams()
  const [l, setL] = useState<Listing | null>(null)
  const [svg, setSvg] = useState('')
  useEffect(() => { adminGetListing(Number(id)).then(setL).catch(() => undefined) }, [id])
  const url = l ? publicUrl(`/l/${l.slug}`) : ''
  useEffect(() => {
    if (url) QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b5d5b', light: '#ffffff' } }).then(setSvg)
  }, [url])
  if (!l) return <Loading />
  return (
    <section className="stack">
      <div className="no-print stack">
        <Link to={localePath(lang, `/admin/l/${l.id}`)}>{backArrow(lang)} {t('admin.back')}</Link>
        <p className="muted" style={{ margin: 0 }}>{t('poster.help')}</p>
        <button type="button" className="btn" onClick={() => window.print()}>🖨️ {t('poster.print')}</button>
      </div>
      <div className="poster" dir="rtl">
        <div className="poster__brand">📍 شو هون · Shuhon</div>
        <div className="poster__langs">دليلك العربي في بلجيكا وأوروبا</div>
        <div className="poster__name" dir="auto">{l.name}</div>
        <div className="poster__qr" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="poster__cta">لاقونا على «شو هون»</div>
        <div className="poster__langs">Retrouvez-nous sur Shuhon · Vind ons op Shuhon · Find us on Shuhon</div>
        <div className="poster__hint">امسح الكود بكاميرا التلفون · Scannez · Scan</div>
        <div className="poster__url" dir="ltr">{url.replace(/^https:\/\//, '')}</div>
      </div>
    </section>
  )
}

export default Component
