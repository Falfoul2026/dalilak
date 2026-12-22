import { useEffect, useRef } from 'react'
import { useT } from '../i18n'
import { COUNTRIES } from '../data/countries'
import { setCountry, useCountry, useOpenCountries } from '../lib/country'

/** Where the visitor lives: the lists only show places in that country. Countries not open yet say "soon". */
export function CountryMenu() {
  const t = useT()
  const country = useCountry()
  const open = useOpenCountries()
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = (e: Event) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])
  const cur = COUNTRIES.find((c) => c.code === country) ?? COUNTRIES[0]
  return (
    <details className="lang-menu country-menu" ref={ref}>
      <summary aria-label={t('country.label')}>
        <span aria-hidden>{cur.flag}</span>
        <span>{t(`country.names.${cur.code}`)}</span>
      </summary>
      <div className="lang-menu__list" role="group" aria-label={t('country.label')}>
        <p className="country-menu__hint">{t('country.label')}</p>
        {COUNTRIES.map((c) => (
          <button key={c.code} type="button" disabled={!open.includes(c.code)} aria-current={c.code === country ? 'true' : undefined}
            onClick={() => { setCountry(c.code); if (ref.current) ref.current.open = false }}>
            <span aria-hidden>{c.flag}</span> {t(`country.names.${c.code}`)}
            {!open.includes(c.code) && <small className="country-menu__soon">{t('country.soon')}</small>}
          </button>
        ))}
      </div>
    </details>
  )
}
