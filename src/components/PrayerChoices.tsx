import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { PRAYER_CITIES, PRAYER_METHODS, getPrayerPrefs, savePrayerPrefs, type PrayerMethod, type PrayerPrefs } from '../lib/prayer'

/** City and method, kept on the device; null until the page runs in the browser. */
export function usePrayerPrefs() {
  const [prefs, setPrefs] = useState<PrayerPrefs | null>(null)
  useEffect(() => setPrefs(getPrayerPrefs()), [])
  const change = (patch: Partial<PrayerPrefs>) => setPrefs((p) => {
    const next = { ...(p ?? getPrayerPrefs()), ...patch }
    savePrayerPrefs(next)
    return next
  })
  return [prefs, change] as const
}

export function PrayerChoices({ prefs, change }: { prefs: PrayerPrefs | null; change: (p: Partial<PrayerPrefs>) => void }) {
  const t = useT()
  return (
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
  )
}
