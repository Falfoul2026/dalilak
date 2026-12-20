import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'

/** Row of shortcuts under the search on Home: jobs, events, paperwork guide, important numbers, Ramadan. */
export function QuickLinks() {
  const t = useT()
  const lang = useLang()
  const items = [
    { to: '/jobs', icon: '💼', label: t('quick.jobs') },
    { to: '/events', icon: '📅', label: t('quick.events') },
    { to: '/guide', icon: '📄', label: t('quick.guide') },
    { to: '/numbers', icon: '☎️', label: t('quick.numbers') },
    { to: '/ramadan', icon: '🌙', label: t('quick.ramadan') },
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
