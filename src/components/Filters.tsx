import { useEffect } from 'react'
import { useLang, useT } from '../i18n'
import { CATEGORIES } from '../data/categories'
import { formatNumber } from '../lib/format'
import { SORTS } from '../lib/useFilters'
import type { SortKey } from '../lib/types'
import { mainCity } from '../data/cities'
import type { CountryCode } from '../data/countries'
import { LAUNCH_PROVINCE_SLUGS, OTHER_PROVINCE_SLUGS, REGIONS, countryOfRegion } from '../data/provinces'
import { currentCountry, useCountry } from '../lib/country'
import { IconChevronDown, IconMap } from './Icons'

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

/** The regions of a country as options. Abroad with the main city behind the name: «Hessen (Frankfurt)». */
export function RegionOptions({ country }: { country: CountryCode }) {
  const t = useT()
  const lang = useLang()
  if (country !== 'BE') {
    return REGIONS[country].map((p) => {
      const name = t(`provinces.${p}`)
      const city = mainCity(p, lang)
      return <option key={p} value={p}>{!city || name.includes(city) ? name : `${name} (${city})`}</option>
    })
  }
  return (
    <>
      {LAUNCH_PROVINCE_SLUGS.map((p) => <option key={p} value={p}>{t(`provinces.${p}`)}</option>)}
      <optgroup label={t('provinces.other')}>
        {OTHER_PROVINCE_SLUGS.map((p) => <option key={p} value={p}>{t(`provinces.${p}`)}</option>)}
      </optgroup>
    </>
  )
}

/** The one city filter of the whole app (places, offers, Buy & Sell, housing, jobs, events): Brussels with all its
 *  communes, Antwerp, Liège, then the other regions; in another country its own regions. `extra`: places we do not know, as they were written. */
export function ProvinceSelect({ value, onChange, id = 'province', extra = [] }: { value: string | null; onChange: (v: string | null) => void; id?: string; extra?: string[] }) {
  const t = useT()
  const country = useCountry()
  // Another country was chosen: a region of the old one would find nothing.
  useEffect(() => {
    const of = countryOfRegion(value)
    if (of && of !== currentCountry()) onChange(null)
  }, [value, country]) // eslint-disable-line react-hooks/exhaustive-deps
  // Looks like a button with a pin (tester feedback, 25 Dec 2026: the plain list was not noticed). The select fills the whole box.
  return (
    <div className={value ? 'city-pick city-pick--on' : 'city-pick'}>
      <span className="city-pick__pin"><IconMap size={24} /></span>
      <label className="city-pick__label" htmlFor={id}>{t('home.chooseCity')}</label>
      <select id={id} className="city-pick__select" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{t('home.allProvinces')}</option>
        <RegionOptions country={country} />
        {extra.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <span className="city-pick__arrow"><IconChevronDown size={20} /></span>
    </div>
  )
}

/** «120 نتيجة» and the order of the list. */
export function ResultsBar({ count, busy, sort, onSort }: { count: number | null; busy: boolean; sort: SortKey; onSort: (s: SortKey) => void }) {
  const t = useT()
  const lang = useLang()
  return (
    <div className="results-bar">
      <span className="results-bar__count" role="status">{busy ? t('list.searching') : count === null ? '' : t('list.count', { n: formatNumber(count, lang) })}</span>
      <label className="results-bar__sort">
        <span>{t('list.sort')}</span>
        <select className="select" value={sort} onChange={(e) => onSort(e.target.value as SortKey)}>
          {SORTS.map((s) => <option key={s} value={s}>{t(`list.sort_${s}`)}</option>)}
        </select>
      </label>
    </div>
  )
}
