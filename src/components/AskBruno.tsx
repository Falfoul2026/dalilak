import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath, splitLocale, type Lang } from '../i18n/langs'
import { CATEGORIES } from '../data/categories'
import { cityLabel } from '../data/cities'
import { countryOfRegion } from '../data/provinces'
import { fixTypos, kindCategories, PAGE_PATH, pickPlaces, understand, type BrunoQuery, type Picked } from '../lib/askBruno'
import { currentCountry } from '../lib/country'
import { isFormPath, isHiddenPath } from '../lib/pagePaths'
import { allPlaces } from '../lib/listings'
import { fetchRunningOffers, type Offer } from '../lib/offers'
import { isSupabaseConfigured } from '../lib/supabase'
import type { Listing } from '../lib/types'
import { BrunoFace } from './BrunoFace'
import { ListingCard } from './ListingCard'
import { OfferCard } from './OfferCard'

/** Any button can open «اسأل برونو» with this event (Bruno's picture on Home, the floating Bruno). */
export const ASK_BRUNO_EVENT = 'dalilak:ask-bruno'
export const openAskBruno = () => window.dispatchEvent(new Event(ASK_BRUNO_EVENT))


interface Answer { q: BrunoQuery; found: Picked<Listing>; offers: Offer[]; error?: boolean }
type Msg = { from: 'me'; text: string } | { from: 'bruno'; answer: Answer | null }

const FAB_SIZE = 64
const FAB_STEP = 32
const FAB_STEPS = 9

/** How far to lift Bruno (px) so he covers as few small controls as possible; the lowest free spot wins.
 *  Wide links (whole cards) do not count: his spot is the empty end of the card. */
function freeSpot(el: HTMLElement): number {
  const left = el.offsetLeft // his place at rest, also while he is slipped aside (offsetLeft ignores transforms)
  const bottom = window.innerHeight - parseFloat(getComputedStyle(el).bottom || '0') + Number(el.dataset.lift ?? 0)
  const wide = document.documentElement.clientWidth * 0.6
  const controls = [...document.querySelectorAll<HTMLElement>('main a, main button, main select, main input')]
    .filter((c) => !(c.tagName === 'A' && c.offsetWidth > wide))
    .map((c) => c.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > left && r.left < left + FAB_SIZE)
  let best = 0
  let least = Infinity
  for (let i = 0; i < FAB_STEPS; i++) {
    const lift = i * FAB_STEP
    const covered = controls.reduce((sum, r) => sum + Math.max(0, Math.min(r.bottom, bottom - lift) - Math.max(r.top, bottom - lift - FAB_SIZE)), 0)
    if (covered < least) { least = covered; best = lift }
    if (least === 0) break
  }
  return best
}

/** The floating Bruno: tap him to ask. Fully visible at rest (Yousef, 22 Dec 2026: the small docked one was not
 *  noticed). He slips to the edge while the page scrolls, comes back at a spot that is free of buttons, and leaves
 *  while someone types. Not on the admin/owner pages, not on forms. */
export function BrunoFab() {
  const t = useT()
  const rest = splitLocale(useLocation().pathname).rest
  const hidden = isHiddenPath(rest) || isFormPath(rest)
  const [typing, setTyping] = useState(false)
  const [scrolling, setScrolling] = useState(false)
  const [lift, setLift] = useState(0)
  const fab = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (hidden) return
    const settle = () => { if (fab.current) setLift(freeSpot(fab.current)); setScrolling(false) }
    let timer = window.setTimeout(settle, 1200) // once the page has loaded its data
    const onMove = () => {
      setScrolling(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(settle, 450)
    }
    window.addEventListener('scroll', onMove, { passive: true })
    window.addEventListener('resize', onMove)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onMove)
      window.removeEventListener('resize', onMove)
    }
  }, [hidden, rest])
  useEffect(() => {
    if (hidden) return
    const onFocus = () => setTyping(/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? ''))
    const onBlur = () => setTyping(false)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('focusout', onBlur)
    return () => {
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('focusout', onBlur)
      setTyping(false)
    }
  }, [hidden, rest])
  if (hidden || typing) return null
  return (
    <button type="button" ref={fab} data-lift={lift} style={{ bottom: `calc(var(--nav-h) + var(--safe-bottom) + ${14 + lift}px)` }}
      className={`bruno-fab${scrolling ? ' bruno-fab--away' : ''}`} onClick={openAskBruno} aria-label={t('bruno.askTitle')}>
      <BrunoFace size={58} />
    </button>
  )
}

/** Looks in the whole category of each kind; a name without a kind is looked up in the whole directory. */
async function findPlaces(q: BrunoQuery): Promise<Picked<Listing>> {
  const categories = kindCategories(q)
  const lists = await Promise.all(categories.length ? categories.map((c) => allPlaces(c)) : [allPlaces(null)])
  return pickPlaces(q, lists.flat())
}

const NOTHING: Picked<Listing> = { places: [], where: 'asked', missing: [] }

async function answerFor(text: string, lang: Lang): Promise<Answer> {
  const country = currentCountry()
  let q = understand(text, country, lang)
  if (!isSupabaseConfigured) return { q, found: NOTHING, offers: [] }
  const wantsPlaces = (x: BrunoQuery) => x.kinds.length > 0 || (x.words.length > 0 && (x.pages.length === 0 || x.weakPages))
  try {
    let found = wantsPlaces(q) ? await findPlaces(q) : NOTHING
    if (!found.places.length && !q.kinds.length && !q.pages.length && q.words.length) {
      const fixed = fixTypos(text, q)
      if (fixed) {
        q = understand(fixed, country, lang)
        if (wantsPlaces(q)) found = await findPlaces(q)
      }
    }
    const wantsOffers = q.pages.includes('offers')
    const offers = q.kinds.length || wantsOffers ? await fetchRunningOffers() : []
    // only offers of places in the answer; all of them for «شو في عروض؟»
    const ids = new Set(found.places.map((p) => p.id))
    const shown = offers.filter((o) => countryOfRegion(o.listing?.province) === country
      && (q.kinds.length ? ids.has(o.listing_id) : !q.province || o.listing?.province === q.province)).slice(0, 3)
    return { q, found, offers: shown }
  } catch {
    return { q, found: NOTHING, offers: [], error: true }
  }
}

/** «اسأل برونو»: a small chat. The visitor writes what they need; Bruno answers with shops, offers and pages
 *  of the app (keyword matching, no AI service, no cost). Browser only. */
export function AskBruno() {
  const t = useT()
  const lang = useLang()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const on = () => setOpen(true)
    window.addEventListener(ASK_BRUNO_EVENT, on)
    return () => window.removeEventListener(ASK_BRUNO_EVENT, on)
  }, [])
  useEffect(() => { setOpen(false) }, [pathname]) // a result link was followed
  useEffect(() => {
    if (!open) return
    input.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs])

  if (!open) return null
  const ask = async (q: string) => {
    const v = q.trim()
    if (!v || busy) return
    setText('')
    setBusy(true)
    setMsgs((m) => [...m, { from: 'me', text: v }, { from: 'bruno', answer: null }])
    const a = await answerFor(v, lang)
    setMsgs((m) => [...m.slice(0, -1), { from: 'bruno', answer: a }])
    setBusy(false)
  }
  const submit = (e: FormEvent) => { e.preventDefault(); void ask(text) }
  const suggestions = [t('bruno.askEx1'), t('bruno.askEx2'), t('bruno.askEx3'), t('bruno.askEx4')]

  return (
    <div className="ask-bruno" role="dialog" aria-modal="true" aria-labelledby="ask-bruno-title" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
      <div className="ask-bruno__sheet">
        <div className="ask-bruno__head">
          <BrunoFace size={44} />
          <h2 id="ask-bruno-title" className="ask-bruno__title">{t('bruno.askTitle')}</h2>
          <button type="button" className="ask-bruno__close" onClick={() => setOpen(false)} aria-label={t('bruno.askClose')}>✕</button>
        </div>
        <div className="ask-bruno__msgs" aria-live="polite">
          <BrunoSays>{t('bruno.askHello')}</BrunoSays>
          {msgs.length === 0 && (
            <div className="ask-bruno__chips">
              {suggestions.map((s) => <button key={s} type="button" className="chip" onClick={() => void ask(s)}>{s}</button>)}
            </div>
          )}
          {msgs.map((m, i) => m.from === 'me'
            ? <p key={i} className="ask-bruno__me" dir="auto">{m.text}</p>
            : <BrunoAnswer key={i} a={m.answer} lang={lang} />)}
          <div ref={end} />
        </div>
        <form className="ask-bruno__form" onSubmit={submit}>
          <label className="visually-hidden" htmlFor="ask-bruno-q">{t('bruno.askPlaceholder')}</label>
          <input id="ask-bruno-q" ref={input} dir="auto" autoComplete="off" enterKeyHint="send" maxLength={200}
            placeholder={t('bruno.askPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn" disabled={busy || !text.trim()}>{t('bruno.askSend')}</button>
        </form>
      </div>
    </div>
  )
}

function BrunoSays({ children }: { children: ReactNode }) {
  return (
    <div className="ask-bruno__bruno">
      <BrunoFace size={32} />
      <div className="ask-bruno__bubble">{children}</div>
    </div>
  )
}

const FIRST = 5

/** The words of the answer: what was found, and honestly when it is not exactly what was asked. */
function useAnswerText() {
  const t = useT()
  const lang = useLang()
  return ({ q, found, offers, error }: Answer): string => {
    if (error) return t('list.error')
    const n = found.places.length
    const kinds = q.kinds.map((k) => t(CATEGORIES.some((c) => c.slug === k) ? `categories.${k}` : `bruno.kind_${k}`)).join(' + ')
    const said = q.words.filter((w) => !found.missing.includes(w)).map((w) => w.raw).join(' ')
    const what = [kinds, said && `«${said}»`].filter(Boolean).join(' ')
    const where = q.city ? cityLabel(q.city, lang) : q.province ? t(`provinces.${q.province}`) : ''
    if (n > 0) {
      const word = found.missing.length <= 2 ? found.missing.map((w) => w.raw).join(' ') : '' // a long sentence: no use repeating it
      if (word) return t(found.where === 'wider' ? 'bruno.askMissingWider' : 'bruno.askMissing', { word, what: found.where === 'asked' && where ? `${kinds} · ${where}` : kinds, where, n })
      if (found.where === 'wider') return t('bruno.askWider', { what, where, n })
      return t('bruno.askCount', { what: where ? `${what} · ${where}` : what, n })
    }
    if (offers.length > 0) return t('bruno.askFoundOffers')
    if (q.pages.length > 0) return t('bruno.askPagesOnly')
    if (q.kinds.length > 0) return t('bruno.askEmpty', { what })
    return t(q.words.length > 0 ? 'bruno.askNone' : 'bruno.askWhat')
  }
}

function BrunoAnswer({ a, lang }: { a: Answer | null; lang: Lang }) {
  const t = useT()
  const text = useAnswerText()
  const [all, setAll] = useState(false)
  if (!a) return <BrunoSays><span className="muted">{t('bruno.loading')}</span></BrunoSays>
  const { q, found, offers } = a
  const listings = all ? found.places : found.places.slice(0, FIRST)
  const nothing = !a.error && found.places.length === 0 && offers.length === 0 && q.pages.length === 0
  // nothing to show: the category it belongs to, or all categories to choose from
  const own = kindCategories(q)
  const categories = !nothing ? [] : CATEGORIES.filter((c) => own.length === 0 || own.includes(c.slug))
  return (
    <>
      <BrunoSays>{text(a)}</BrunoSays>
      {listings.length > 0 && (
        <ul className="listing-list ask-bruno__list">
          {/* search puts subscribed shops first because they pay, so they carry the paid label (as on Home) */}
          {listings.map((x) => <li key={x.id}><ListingCard l={x} featured={x.premium_active} /></li>)}
        </ul>
      )}
      {listings.length < found.places.length && (
        <button type="button" className="btn-link ask-bruno__all" onClick={() => setAll(true)}>{t('bruno.askShowAll', { n: found.places.length })}</button>
      )}
      {offers.length > 0 && (
        <>
          {listings.length > 0 && <BrunoSays>{t('bruno.askFoundOffers')}</BrunoSays>}
          <div className="stack ask-bruno__list">{offers.map((o) => <OfferCard key={o.id} o={o} />)}</div>
        </>
      )}
      {(q.pages.length > 0 || categories.length > 0) && (
        <div className="ask-bruno__chips">
          {q.pages.map((p) => <Link key={p} className="chip chip--link" to={localePath(lang, PAGE_PATH[p])}>{t(`bruno.page_${p}`)}</Link>)}
          {categories.map((c) => (
            <Link key={c.slug} className="chip chip--link" to={`${localePath(lang, '/')}?${new URLSearchParams({ c: c.slug, ...(q.province ? { p: q.province } : {}) })}`}>
              {c.icon} {t(`categories.${c.slug}`)}
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
