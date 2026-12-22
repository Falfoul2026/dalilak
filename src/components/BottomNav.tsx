import { NavLink } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { IconHeart, IconHome, IconPlus, IconSettings, IconStar, IconTag } from './Icons'

export function BottomNav() {
  const t = useT()
  const lang = useLang()
  const items = [
    { to: '/', label: t('nav.home'), icon: <IconHome />, end: true },
    { to: '/offers', label: t('nav.offers'), icon: <IconTag /> },
    { to: '/top', label: t('nav.top'), icon: <IconStar /> },
    // the heart is for what the visitor saved, never for paid places (those are reached from Home)
    { to: '/saved', label: t('nav.saved'), icon: <IconHeart /> },
    { to: '/add', label: t('nav.add'), icon: <IconPlus /> },
    { to: '/settings', label: t('nav.settings'), icon: <IconSettings /> },
  ]
  return (
    <nav className="bottom-nav" aria-label={t('app.name')}>
      <ul>
        {items.map((i) => (
          <li key={i.to}>
            <NavLink to={localePath(lang, i.to)} end={i.end}>
              {i.icon}
              <span>{i.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
