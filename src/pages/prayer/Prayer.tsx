import { useEffect, useState } from 'react'
import { useNow } from '../../lib/useNow'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { formatDay } from '../../lib/format'
import {
  PRAYER_CITIES, PRAYER_METHODS, PRAYER_NAMES, brusselsDay, cityBySlug, formatPrayerTime, getPrayerPrefs, nextPrayer,
  prayerTimes, savePrayerPrefs, type PrayerMethod, type PrayerPrefs,
} from '../../lib/prayer'

/** «مواقيت الصلاة»: calculated in the browser (the pre-rendered page has only the title and the choices). */
export function Component() {
  const t = useT()
  const lang = useLang()
  const now = useNow()
  const [prefs, setPrefs] = useState<PrayerPrefs | null>(null)
  useEffect(() => setPrefs(getPrayerPrefs()), [])
  const change = (patch: Partial<PrayerPrefs>) => setPrefs((p) => {
    const next = { ...(p ?? getPrayerPrefs()), ...patch }
    savePrayerPrefs(next)
    return next
  })

  const city = prefs && cityBySlug(prefs.city)
  const day = now && brusselsDay(now)
  const times = city && prefs && day ? prayerTimes(city, prefs.method, day) : null
  const next = city && prefs && now ? nextPrayer(city, prefs.method, now) : null

  return (
    <>
      <Head>
        <title>{`${t('prayer.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('prayer.desc')} />
      </Head>
      <h1 className="page-title">🕌 {t('prayer.title')}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{t('prayer.desc')}</p>

      <div className="prayer-choices">
        <label>
          <span>{t('prayer.city')}</span>
          <select className="select" value={prefs?.city ?? 'brussels'} onChange={(e) => change({ city: e.target.value })}>
            {PRAYER_CITIES.map((c) => <option key={c.slug} value={c.slug}>{t(`prayer.cities.${c.slug}`)}</option>)}
          </select>
        </label>
        <label>
          <span>{t('prayer.method')}</span>
          <select className="select" value={prefs?.method ?? 'mwl'} onChange={(e) => change({ method: e.target.value as PrayerMethod })}>
            {PRAYER_METHODS.map((m) => <option key={m} value={m}>{t(`prayer.methods.${m}`)}</option>)}
          </select>
        </label>
      </div>

      {times && next && day && (
        <section className="card prayer-card" aria-live="polite">
          <p className="prayer-card__day">{t('prayer.today', { date: formatDay(day, lang) })}</p>
          <ul className="prayer-list">
            {PRAYER_NAMES.map((n) => {
              const isNext = !next.tomorrow && next.name === n
              return (
                <li key={n} className={`prayer-row${isNext ? ' prayer-row--next' : ''}${n === 'sunrise' ? ' prayer-row--muted' : ''}`}
                  aria-current={isNext ? 'time' : undefined}>
                  <span>{t(`prayer.names.${n}`)}</span>
                  <b dir="ltr">{formatPrayerTime(times[n])}</b>
                </li>
              )
            })}
          </ul>
          {next.tomorrow && (
            <p className="prayer-card__next">
              {t('prayer.next', { name: t('prayer.names.fajr'), time: formatPrayerTime(next.at) })} {t('prayer.tomorrow')}
            </p>
          )}
        </section>
      )}
      <p className="muted" style={{ fontSize: 13 }}>{t('prayer.note')}</p>
    </>
  )
}

export default Component
