import { useLang, useT } from '../i18n'
import { formatDate } from '../lib/format'
import type { Listing } from '../lib/types'

/** Paid placement always says «إعلان» (EU law; Yousef, 22 Dec 2026). */
export const FeaturedBadge = () => <span className="badge badge--featured">{useT()('labels.featured')}</span>
export const VerifiedBadge = () => <span className="badge badge--verified">✓ {useT()('labels.verified')}</span>

/** «بيحكي عربي – تم التحقق» only when Yousef checked it himself (`arabic_verified_on`, 0026); otherwise «call and check». */
export function ArabicBadge({ l, withDate = false }: { l: Pick<Listing, 'arabic_verified_on'>; withDate?: boolean }) {
  const t = useT()
  const lang = useLang()
  if (!l.arabic_verified_on) return <span className="badge badge--verify">{t('labels.verifyArabic')}</span>
  const on = t('labels.arabicVerifiedOn', { date: formatDate(`${l.arabic_verified_on}T12:00:00Z`, lang) })
  return (
    <>
      <span className="badge badge--verified" title={on}>✓ {t('labels.arabicVerified')}</span>
      {withDate && <span className="muted badge-date">{on}</span>}
    </>
  )
}
