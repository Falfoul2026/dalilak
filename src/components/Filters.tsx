import { useT } from '../i18n'
import { CATEGORIES } from '../data/categories'
import { LAUNCH_PROVINCE_SLUGS, OTHER_PROVINCE_SLUGS } from '../data/provinces'

/** Grid of icon tiles; tapping the selected tile again shows everything. */
export function TileGrid<T extends string>({ items, value, onChange, label }: {
  items: { slug: T; icon: string; label: string }[]
  value: T | null
  onChange: (v: T | null) => void
  label: string
}) {
  return (
    <div className={`cat-grid cat-grid--${Math.min(items.length, 5)}`} role="group" aria-label={label}>
      {items.map((c) => (
        <button key={c.slug} type="button" className="cat-tile" aria-pressed={value === c.slug} onClick={() => onChange(value === c.slug ? null : c.slug)}>
          <span className="cat-tile__icon" aria-hidden>{c.icon}</span>
          <span className="cat-tile__label">{c.label}</span>
        </button>
      ))}
    </div>
  )
}

/** `from`/`to`: show only part of the categories (Home puts an ad between the two rows). */
export function CategoryGrid({ value, onChange, from = 0, to = CATEGORIES.length }: {
  value: string | null; onChange: (v: string | null) => void; from?: number; to?: number
}) {
  const t = useT()
  return (
    <TileGrid label={t('home.allCategories')} value={value} onChange={onChange}
      items={CATEGORIES.slice(from, to).map((c) => ({ slug: c.slug as string, icon: c.icon, label: t(`categories.${c.slug}`) }))} />
  )
}

export function ProvinceSelect({ value, onChange, id = 'province' }: { value: string | null; onChange: (v: string | null) => void; id?: string }) {
  const t = useT()
  return (
    <>
      <label className="visually-hidden" htmlFor={id}>{t('home.allProvinces')}</label>
      <select id={id} className="select" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{t('home.allProvinces')}</option>
        {LAUNCH_PROVINCE_SLUGS.map((p) => <option key={p} value={p}>{t(`provinces.${p}`)}</option>)}
        <optgroup label={t('provinces.other')}>
          {OTHER_PROVINCE_SLUGS.map((p) => <option key={p} value={p}>{t(`provinces.${p}`)}</option>)}
        </optgroup>
      </select>
    </>
  )
}
