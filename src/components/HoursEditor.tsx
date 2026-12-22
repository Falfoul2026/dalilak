import { useT } from '../i18n'
import { DAY_KEYS } from '../lib/hours'
import type { DayKey, Hours } from '../lib/types'

/** Weekly opening hours: one range per day (used by the shop owner and by the admin). */
export function HoursEditor({ value, onChange }: { value: Hours; onChange: (h: Hours) => void }) {
  const t = useT()
  const setDay = (d: DayKey, r: [string, string][] | undefined) => {
    const next = { ...value }
    if (r && r.length) next[d] = r
    else delete next[d]
    onChange(next)
  }
  return (
    <div className="hours-edit">
      {DAY_KEYS.map((d) => {
        const r = value[d]?.[0]
        return (
          <div key={d} className="hours-edit__row">
            <label className="check"><input type="checkbox" checked={Boolean(r)} onChange={(e) => setDay(d, e.target.checked ? [['09:00', '18:00']] : undefined)} />{t(`hours.days.${d}`)}</label>
            {r ? (
              <span dir="ltr" className="hours-edit__times">
                <input type="time" required value={r[0]} onChange={(e) => setDay(d, [[e.target.value, r[1]]])} />
                –
                <input type="time" required value={r[1]} onChange={(e) => setDay(d, [[r[0], e.target.value]])} />
              </span>
            ) : <span className="muted">{t('hours.closed')}</span>}
          </div>
        )
      })}
    </div>
  )
}
