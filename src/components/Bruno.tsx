import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath, splitLocale } from '../i18n/langs'
import { brunoImg, fetchBrunoPick, fetchBrunoSettings, youtubeId, type BrunoPick, type BrunoSettings } from '../lib/bruno'
import { ListingCard } from './ListingCard'
import { OfferCard } from './OfferCard'
import { FeaturedBadge } from './Badges'
import { BrunoFace } from './BrunoFace'
import { openAskBruno } from './AskBruno'


const WELCOME_KEY = 'dalilak.welcomed'

/** First open: Bruno says hello and shows what the app does. Browser only (never pre-rendered), once per device,
 *  never on the admin or owner pages. */
export function BrunoWelcome() {
  const t = useT()
  const { pathname } = useLocation()
  const rest = splitLocale(pathname).rest
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (/^\/(admin|owner)/.test(rest)) return
    let seen = true
    try { seen = localStorage.getItem(WELCOME_KEY) === '1' } catch { /* private mode: do not show */ }
    setShow(!seen)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!show) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [show]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null
  function close() {
    try { localStorage.setItem(WELCOME_KEY, '1') } catch { /* ignore */ }
    setShow(false)
  }
  return (
    <div className="bruno-welcome" role="dialog" aria-modal="true" aria-labelledby="bruno-welcome-title">
      <div className="bruno-welcome__card">
        <img className="bruno-welcome__img" src={brunoImg('full')} alt={t('bruno.alt')} width={280} height={352} />
        <h2 id="bruno-welcome-title" className="bruno-welcome__title">{t('bruno.welcomeHi')}</h2>
        <p className="bruno-welcome__text">{t('bruno.welcomeText')}</p>
        <ul className="bruno-welcome__list">
          <li>{t('bruno.welcome1')}</li>
          <li>{t('bruno.welcome2')}</li>
          <li>{t('bruno.welcome3')}</li>
        </ul>
        <button type="button" className="btn btn--block" autoFocus onClick={close}>{t('bruno.welcomeGo')}</button>
      </div>
    </div>
  )
}

function useBrunoSettings() {
  const [s, setS] = useState<BrunoSettings | null | undefined>(undefined) // undefined: still loading
  useEffect(() => { void fetchBrunoSettings().then(setS) }, [])
  return s
}

const CHANNELS = [
  { key: 'youtube_url', name: 'YouTube', cls: 'yt' },
  { key: 'tiktok_url', name: 'TikTok', cls: 'tt' },
  { key: 'instagram_url', name: 'Instagram', cls: 'ig' },
  { key: 'facebook_url', name: 'Facebook', cls: 'fb' },
] as const

/** Home (Bruno first – decision by Yousef 21 Dec 2026): a slim row with his picture and «اسأل برونو»,
 *  and small buttons to his channels under it (back on 22 Dec 2026 at his request). Links come from /admin/bruno; a
 *  link that is not set is not shown. His latest video is at the end of Home (`BrunoVideo`). */
export function BrunoSection() {
  const t = useT()
  const s = useBrunoSettings()
  const channels = s ? CHANNELS.filter((c) => s[c.key]) : []
  return (
    <section className="bruno-card bruno-card--slim card">
      <button type="button" className="bruno-card__ask" onClick={openAskBruno}>
        <BrunoFace size={48} />
        <span className="bruno-card__intro">
          <b className="bruno-card__title">{t('bruno.askTitle')}</b>
          <span className="bruno-card__text">{t('bruno.short')}</span>
        </span>
        <span className="bruno-card__go" aria-hidden>💬</span>
      </button>
      {/* the row keeps its height while loading, so the page does not jump */}
      {(s === undefined || channels.length > 0) && (
        <div className="bruno-follow" role="group" aria-label={t('bruno.followTitle')}>
          {channels.map((c) => (
            <a key={c.key} className={`bruno-follow__btn bruno-follow__btn--${c.cls}`} href={s![c.key]!} target="_blank" rel="noopener noreferrer">{c.name}</a>
          ))}
        </div>
      )}
    </section>
  )
}

/** End of Home: who Bruno is and his latest video (/admin/bruno). Hidden without a video. */
export function BrunoVideo() {
  const t = useT()
  const s = useBrunoSettings()
  const vid = youtubeId(s?.video_url ?? null)
  if (!s?.video_url) return null
  return (
    <section className="bruno-card card" aria-labelledby="bruno-title">
      <div className="bruno-card__head">
        <img className="bruno-card__img" src={brunoImg('full')} alt="" width={72} height={91} loading="lazy" />
        <div className="bruno-card__intro">
          <h2 id="bruno-title" className="bruno-card__title">{t('bruno.followTitle')}</h2>
          <p className="bruno-card__text">{t('bruno.text')}</p>
        </div>
      </div>
        <a className="bruno-video" href={s.video_url} target="_blank" rel="noopener noreferrer">
          {vid
            ? <img src={`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`} alt="" loading="lazy" width={480} height={360} />
            : <img src={brunoImg('face')} alt="" loading="lazy" className="bruno-video__fallback" />}
          <span className="bruno-video__play" aria-hidden>▶</span>
          <span className="bruno-video__label">{t('bruno.latest')}</span>
        </a>
    </section>
  )
}

/** Home: «برونو بيرشّح» – Bruno's pick of the week (a shop or one of its offers). A pick the shop paid for
 *  carries «إعلان · مميّز» (EU rules on advertising). Hidden when there is no pick this week. */
export function BrunoPickBox() {
  const t = useT()
  const lang = useLang()
  const [pick, setPick] = useState<BrunoPick | null>(null)
  useEffect(() => { fetchBrunoPick().then(setPick).catch(() => setPick(null)) }, [])
  if (!pick) return null
  return (
    <section className={`bruno-pick card${pick.is_paid ? ' bruno-pick--paid' : ''}`} aria-labelledby="bruno-pick-title">
      <div className="bruno-pick__head">
        <BrunoFace size={52} />
        <div className="bruno-pick__intro">
          <h2 id="bruno-pick-title" className="bruno-pick__title">{t('bruno.pickTitle')}</h2>
          <span className="bruno-pick__week">{t('bruno.pickWeek')}</span>
        </div>
        {pick.is_paid && (
          <span className="bruno-pick__labels"><FeaturedBadge /></span>
        )}
      </div>
      {pick.note && <p className="bruno-pick__note" dir="auto">“{pick.note}”</p>}
      {pick.offer ? <OfferCard o={pick.offer} /> : <ListingCard l={pick.listing} />}
      {pick.offer && (
        <Link className="btn-link" to={localePath(lang, `/l/${pick.listing.slug}`)}>{t('bruno.pickSee')}</Link>
      )}
    </section>
  )
}
