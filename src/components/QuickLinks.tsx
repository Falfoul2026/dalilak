import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { hasBelgianPages, hasSettlingPages, useCountry } from '../lib/country'
import { useSections } from '../lib/sections'

/** Shortcuts on Home: professionals, paperwork guide, numbers, Ramadan, feedback, advertise, and housing, businesses for sale, jobs and events only
 *  while they have something to show (an empty section is not promoted). The pages written for Belgium are left out abroad. */
export function QuickLinks() {
  const t = useT()
  const lang = useLang()
  const has = useSections()
  const country = useCountry()
  const belgian = hasBelgianPages(country)
  const items = [
    has.housing && { to: '/housing', icon: '🏠', label: t('quick.housing') },
    has.shops && { to: '/shops-for-sale', icon: '🏪', label: t('quick.shops') },
    { to: '/pros', icon: '👨‍⚕️', label: t('quick.pros') },
    has.jobs && { to: '/jobs', icon: '💼', label: t('quick.jobs') },
    has.events && { to: '/events', icon: '📅', label: t('quick.events') },
    hasSettlingPages(country, lang) && { to: '/guide', icon: '📄', label: t('quick.guide') },
    belgian && { to: '/numbers', icon: '☎️', label: t('quick.numbers') },
    belgian && { to: '/ramadan', icon: '🌙', label: t('quick.ramadan') },
    { to: '/feedback', icon: '💬', label: t('quick.feedback') },
    { to: '/advertise', icon: '📣', label: t('quick.advertise') },
  ].filter((i) => i !== false)
  const cols = items.length === 9 ? 3 : items.length <= 4 || items.length > 6 ? 4 : items.length === 5 ? 5 : 3
  return (
    <nav className="quick-links" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-label={t('quick.label')}>
      {items.map((i) => (
        <Link key={i.to} to={localePath(lang, i.to)} className="quick-links__item">
          <span aria-hidden>{i.icon}</span>
          <span>{i.label}</span>
        </Link>
      ))}
    </nav>
  )
}
