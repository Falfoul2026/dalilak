import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { cityBySlug, formatPrayerTime, getPrayerPrefs, nextPrayer, type PrayerPrefs } from '../lib/prayer'
import { useNow } from '../lib/useNow'

/** Small strip on Home: "Next prayer: Asr 14:22 (Brussels)", links to the full times. Browser only. */
export function NextPrayer() {
  const t = useT()
  const lang = useLang()
  const now = useNow()
  const [prefs, setPrefs] = useState<PrayerPrefs | null>(null)
  useEffect(() => setPrefs(getPrayerPrefs()), [])
  if (!now || !prefs) return null
  const city = cityBySlug(prefs.city)
  const next = nextPrayer(city, prefs.method, now)
  return (
    <Link to={localePath(lang, '/prayer')} className="next-prayer">
      <span aria-hidden>🕌</span>
      <span className="next-prayer__text">
        {t('prayer.next', { name: t(`prayer.names.${next.name}`), time: formatPrayerTime(next.at) })}
        {next.tomorrow ? ` ${t('prayer.tomorrow')}` : ''} · {t(`prayer.cities.${city.slug}`)}
      </span>
      <span className="next-prayer__all">{t('prayer.all')}</span>
    </Link>
  )
}
