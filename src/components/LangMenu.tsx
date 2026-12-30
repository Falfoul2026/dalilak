import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { LANGS, LANG_NAMES, localePath, type Lang } from '../i18n/langs'
import { saveLang } from '../lib/prefs'
import { IconGlobe } from './Icons'

/** One small button in the header that opens the list of the four languages (plain links, crawlable). The choice is kept for the next opening. */
export function LangMenu({ lang, rest }: { lang: Lang; rest: string }) {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (e: Event) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])
  return (
    <details className="lang-menu" ref={ref} key={rest + lang}>
      <summary aria-label="Language">
        <IconGlobe size={18} />
        <span>{LANG_NAMES[lang]}</span>
      </summary>
      <nav className="lang-menu__list" aria-label="Language">
        {LANGS.map((l) => (
          <Link key={l} to={localePath(l, rest)} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined} onClick={() => saveLang(l)}>
            {LANG_NAMES[l]}
          </Link>
        ))}
      </nav>
    </details>
  )
}
