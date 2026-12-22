import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { topRated } from '../lib/listings'
import { isSupabaseConfigured } from '../lib/supabase'
import type { Filters, Listing } from '../lib/types'
import { openAskBruno } from './AskBruno'
import { BrunoFace } from './BrunoFace'
import { ListingCard } from './ListingCard'

/** Nothing found: say so, offer to drop one filter at a time, and show a few well-rated places close to the search. */
export function NoResults({ filters, onChange }: { filters: Filters; onChange: (patch: Partial<Filters>) => void }) {
  const t = useT()
  const { q, category, province } = filters
  const [near, setNear] = useState<Listing[]>([])
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let alive = true
    // same category anywhere first, then the same city, then the best of all
    const tries: [string | null, string | null][] = [[category, province], [category, null], [null, province], [null, null]]
    void (async () => {
      for (const [c, p] of tries) {
        const r = await topRated(c, p, 3).catch(() => [])
        if (r.length > 0) { if (alive) setNear(r); return }
      }
    })()
    return () => { alive = false }
  }, [category, province])
  return (
    <div className="stack">
      <div className="card stack no-results">
        <div className="bruno-empty"><BrunoFace size={56} /><b>{t('list.noneTitle')}</b></div>
        <span className="muted">{t('list.noneHint')}</span>
        <div className="no-results__chips">
          {q.trim() && <button type="button" className="chip" onClick={() => onChange({ q: '' })}>✕ {t('list.clearText', { q: q.trim() })}</button>}
          {province && <button type="button" className="chip" onClick={() => onChange({ province: null })}>📍 {t('list.clearCity')}</button>}
          {category && <button type="button" className="chip" onClick={() => onChange({ category: null })}>🔎 {t('list.clearCategory')}</button>}
          <button type="button" className="chip" onClick={openAskBruno}>🐻 {t('bruno.askTitle')}</button>
        </div>
      </div>
      {near.length > 0 && (
        <>
          <h3 className="section-title">{t('list.maybe')}</h3>
          <ul className="listing-list">{near.map((l) => <li key={l.id}><ListingCard l={l} /></li>)}</ul>
        </>
      )}
    </div>
  )
}
