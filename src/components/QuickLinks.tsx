import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'

/** Shortcuts on Home (2 rows of 4): housing, professionals, jobs, events, paperwork guide, numbers, Ramadan, advertise. */
export function QuickLinks() {
  const t = useT()
  const lang = useLang()
  const items = [
    { to: '/housing', icon: '🏠', label: t('quick.housing') },
    { to: '/pros', icon: '👨‍⚕️', label: t('quick.pros') },
    { to: '/jobs', icon: '💼', label: t('quick.jobs') },
    { to: '/events', icon: '📅', label: t('quick.events') },
    { to: '/guide', icon: '📄', label: t('quick.guide') },
    { to: '/numbers', icon: '☎️', label: t('quick.numbers') },
    { to: '/ramadan', icon: '🌙', label: t('quick.ramadan') },
    { to: '/advertise', icon: '📣', label: t('quick.advertise') },
  ]
  return (
    <nav className="quick-links" aria-label={t('quick.label')}>
      {items.map((i) => (
        <Link key={i.to} to={localePath(lang, i.to)} className="quick-links__item">
          <span aria-hidden>{i.icon}</span>
          <span>{i.label}</span>
        </Link>
      ))}
    </nav>
  )
}
