import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { BrunoFace } from './BrunoFace'

/** Home: «وصلت جديد؟» – the way into the newcomer steps. */
export function NewcomerCard() {
  const t = useT()
  const lang = useLang()
  return (
    <Link to={localePath(lang, '/newcomer')} className="newcomer-card">
      <span className="newcomer-card__icon" aria-hidden>🧳</span>
      <span className="newcomer-card__body">
        <b>{t('newcomer.cardTitle')}</b>
        <span>{t('newcomer.cardText')}</span>
      </span>
      <BrunoFace size={48} />
    </Link>
  )
}
