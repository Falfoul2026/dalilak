import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { isLang, localePath, splitLocale, type Lang } from '../i18n/langs'
import { getSavedLang, saveLang } from '../lib/prefs'
import { brunoImg, cityImg, fetchBrunoPick, fetchBrunoSettings, youtubeId, type BrunoPick, type BrunoSettings } from '../lib/bruno'
import { trText } from '../lib/i18nText'
import { ListingCard } from './ListingCard'
import { OfferCard } from './OfferCard'
import { FeaturedBadge } from './Badges'
import { BrunoFace } from './BrunoFace'
import { openAskBruno } from './AskBruno'
import { isNativeApp } from '../lib/platform'

const WELCOME_KEY = 'dalilak.welcomed'
const WELCOME_MS = 3800

/** Hello in the app's languages and those of the next countries: the same bubbles in every interface language. A tap opens the
 *  app in that language (`open`; tester feedback 28 Dec 2026). German, Spanish and Italian open English until the app has them. */
const HELLOS: { lang: string; text: string; open: Lang }[] = [
  { lang: 'ar', text: 'مرحبا', open: 'ar' },
  { lang: 'fr', text: 'Bonjour', open: 'fr' },
  { lang: 'nl', text: 'Hallo', open: 'nl' },
  { lang: 'en', text: 'Hello', open: 'en' },
  { lang: 'de', text: 'Guten Tag', open: 'en' },
  { lang: 'es', text: '¡Hola!', open: 'en' },
  { lang: 'it', text: 'Ciao', open: 'en' },
]

/** Opening screen (decisions by Yousef 23 and 26 Dec 2026): Bruno holds the sign «شو / هون» above the city at night, "hello"
 *  bubbles around him; a bubble opens the app in its language. Shown each time the app is opened (on the website: once per visit, and only when it starts on Home), it
 *  goes away by itself or with a tap. Browser only (never pre-rendered), never on the admin or owner pages.
 *  An app opened on the Arabic Home goes to the language chosen last time first. */
export function BrunoWelcome() {
  const t = useT()
  const lang = useLang()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const rest = splitLocale(pathname).rest
  const [show, setShow] = useState(false)
  const [ready, setReady] = useState(false) // his picture is loaded: start the animation and the clock
  useEffect(() => {
    if (/^\/(admin|owner)/.test(rest)) return
    if (!isNativeApp() && rest !== '/') return
    try {
      if (sessionStorage.getItem(WELCOME_KEY) === '1') return
      const saved = getSavedLang()
      if (rest === '/' && isLang(saved) && saved !== lang) { navigate(localePath(saved, '/'), { replace: true }); return } // shown there
      sessionStorage.setItem(WELCOME_KEY, '1')
    } catch { return /* storage blocked: it would come back on every page load */ }
    setShow(true)
  }, [lang]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!show) return
    const close = () => setShow(false)
    const timer = window.setTimeout(close, WELCOME_MS) // also ends it when the picture never loads
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => { window.clearTimeout(timer); window.removeEventListener('keydown', onKey) }
  }, [show, ready])
  if (!show) return null
  const choose = (to: Lang) => {
    saveLang(to)
    setShow(false)
    if (to !== lang) navigate(localePath(to, rest), { replace: true })
  }
  return (
    <div className={`bruno-hello${ready ? ' bruno-hello--ready' : ''}`}>
      <button type="button" className="bruno-hello__close" autoFocus aria-label={t('bruno.welcomeClose')} onClick={() => setShow(false)} />
      <span className="bruno-hello__city" style={{ backgroundImage: `url(${cityImg()})` }} />
      <span className="bruno-hello__stage" dir="ltr">
        {HELLOS.map((h) => (
          <button type="button" key={h.lang} className={`bruno-hello__bubble bruno-hello__bubble--${h.lang}`} lang={h.lang} dir="auto" onClick={() => choose(h.open)}>{h.text}</button>
        ))}
        <img className="bruno-hello__bear" src={brunoImg('sign')} alt="" onLoad={() => setReady(true)} />
      </span>
      <span className="bruno-hello__tagline">{t('app.tagline')}</span>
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
      {pick.note && <p className="bruno-pick__note" dir="auto">“{trText(pick.i18n, 'note', pick.note, lang)}”</p>}
      {pick.offer ? <OfferCard o={pick.offer} /> : <ListingCard l={pick.listing} />}
      {pick.offer && (
        <Link className="btn-link" to={localePath(lang, `/l/${pick.listing.slug}`)}>{t('bruno.pickSee')}</Link>
      )}
    </section>
  )
}
