import { useCallback, useEffect, useState } from 'react'
import { useLang, useT } from '../../i18n'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { Loading } from '../../components/ListState'
import { COUNTRIES, DEFAULT_COUNTRY } from '../../data/countries'
import { adminCountries, adminSetCountryActive, type CountryRow } from '../../lib/admin'
import { loadOpenCountries } from '../../lib/country'
import { formatNumber } from '../../lib/format'

export function Component() {
  return <AdminGate><AdminCountries /></AdminGate>
}

/** Countries: open one when its shops are ready (migration 0027). Visitors see the change at once, also in the app. */
function AdminCountries() {
  const t = useT()
  const lang = useLang()
  const [rows, setRows] = useState<CountryRow[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const fail = useCallback((e: unknown) => setMsg(t('admin.error', { msg: (e as Error).message })), [t])
  const load = useCallback(() => adminCountries().then(setRows), [])
  useEffect(() => { load().catch((e) => { setRows([]); fail(e) }) }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async (r: CountryRow) => {
    setBusy(true)
    setMsg(t('admin.saving'))
    try {
      await adminSetCountryActive(r.code, !r.is_active)
      await Promise.all([load(), loadOpenCountries(true)])
      setMsg(t('admin.saved'))
    } catch (e) { fail(e) } finally { setBusy(false) }
  }

  return (
    <section className="stack">
      <AdminTabs active="countries" />
      <p className="muted" style={{ margin: 0 }}>{t('admin.countriesHint')}</p>
      {msg && <p className="form__msg" role="status">{msg}</p>}
      {rows === null ? <Loading /> : rows.map((r) => (
        <div key={r.code} className="card stack" style={{ gap: 8 }}>
          <div className="section-head">
            <h2 className="section-title" style={{ margin: 0 }}>{COUNTRIES.find((c) => c.code === r.code)?.flag} {t(`country.names.${r.code}`)}</h2>
            <span className="muted">{t('admin.countryShops', { n: formatNumber(r.shops, lang) })}</span>
          </div>
          <span>{r.is_active ? '🟢' : '⚪'} {t(r.is_active ? 'admin.countryOpen' : 'admin.countryClosed')}</span>
          {!r.is_active && r.shops === 0 && <span className="muted">{t('admin.countryEmpty')}</span>}
          {r.code !== DEFAULT_COUNTRY && (
            <button type="button" className={r.is_active ? 'btn btn--ghost' : 'btn'} disabled={busy || (!r.is_active && r.shops === 0)} onClick={() => void toggle(r)}>
              {t(r.is_active ? 'admin.closeCountry' : 'admin.openCountry')}
            </button>
          )}
        </div>
      ))}
    </section>
  )
}

export default Component
