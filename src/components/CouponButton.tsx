import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { trText } from '../lib/i18nText'
import { reviewPath } from '../lib/reviews'
import { couponCode, couponQrText } from '../lib/owner'
import type { Offer } from '../lib/offers'

/** «اعرض الكوبون»: a code (and its QR) for this offer, made once on this phone. The shop checks it once in its dashboard. */
export function CouponButton({ o }: { o: Offer }) {
  const t = useT()
  const lang = useLang()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [svg, setSvg] = useState('')
  useEffect(() => {
    if (!open) return
    const c = couponCode(o.id)
    setCode(c)
    QRCode.toString(couponQrText(o.id, c), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b5d5b', light: '#ffffff' } })
      .then(setSvg).catch(() => setSvg(''))
  }, [open, o.id])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [open])
  return (
    <>
      <button type="button" className="coupon-btn" onClick={() => setOpen(true)}>🎟️ {t('coupon.show')}</button>
      {open && (
        <div className="coupon-overlay" role="dialog" aria-modal="true" aria-label={t('coupon.title')} onClick={() => setOpen(false)}>
          <div className="coupon" onClick={(e) => e.stopPropagation()}>
            <p className="coupon__shop" dir="auto">{o.listing?.name}</p>
            <p className="coupon__title" dir="auto"><b dir="ltr">-{o.discount_percent}%</b> · {trText(o.i18n, 'title', o.title, lang)}</p>
            {svg && <div className="coupon__qr" dangerouslySetInnerHTML={{ __html: svg }} />}
            <p className="coupon__code" dir="ltr">{code}</p>
            <p className="muted coupon__hint">{t('coupon.hint')}</p>
            {code && <Link className="btn-link" to={localePath(lang, reviewPath(couponQrText(o.id, code)))}>⭐ {t('review.afterVisit')}</Link>}
            <button type="button" className="btn btn--block" onClick={() => setOpen(false)}>{t('coupon.close')}</button>
          </div>
        </div>
      )}
    </>
  )
}
