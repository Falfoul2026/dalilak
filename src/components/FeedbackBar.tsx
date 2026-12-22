import { Link, useLocation } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath, splitLocale } from '../i18n/langs'
import { isFormPath, isHiddenPath } from '../lib/pagePaths'

/** «عندك ملاحظة؟» at the end of every page, except the admin/owner pages and pages that are a form themselves. */
export function FeedbackBar() {
  const t = useT()
  const lang = useLang()
  const { pathname, search } = useLocation()
  const rest = splitLocale(pathname).rest
  if (isHiddenPath(rest) || isFormPath(rest)) return null
  return (
    <Link to={localePath(lang, '/feedback')} state={{ from: `${rest}${search}` }} className="feedback-bar">
      <span className="feedback-bar__icon" aria-hidden>💬</span>
      <span>
        <b>{t('feedback.barTitle')}</b>
        <span className="muted">{t('feedback.barSub')}</span>
      </span>
    </Link>
  )
}
