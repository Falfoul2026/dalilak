import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { formatDay } from '../lib/format'
import { cityBySlug, formatPrayerTime } from '../lib/prayer'
import { countdown, ramadanState } from '../lib/ramadan'
import { useNow } from '../lib/useNow'
import { usePrayerPrefs } from './PrayerChoices'

/** On Home from 40 days before Ramadan until its last day: days left, or the iftar/imsak countdown. */
export function RamadanStrip() {
  const t = useT()
  const lang = useLang()
  const now = useNow()
  const [prefs] = usePrayerPrefs()
  if (!now || !prefs) return null
  const s = ramadanState(cityBySlug(prefs.city), prefs.method, now)
  if (s.phase === 'after' || (s.phase === 'before' && s.daysLeft > 40)) return null
  const text = s.phase === 'before'
    ? t('ramadan.before', { n: s.daysLeft, date: formatDay(s.start, lang) })
    : `${t('ramadan.dayN', { n: s.dayN })} · ${t(s.next.what === 'iftar' ? 'ramadan.toIftar' : 'ramadan.toImsak', { ...countdown(now, s.next.at), time: formatPrayerTime(s.next.at) })}`
  return (
    <Link to={localePath(lang, '/ramadan')} className="next-prayer ramadan-strip">
      <span aria-hidden>🌙</span>
      <span className="next-prayer__text">{text}</span>
    </Link>
  )
}
