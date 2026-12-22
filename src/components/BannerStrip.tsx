import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { bannerImageUrl, fetchRunningBanners, shopSlugFromLink, type Banner, type HouseAdKind } from '../lib/banners'
import { isSupabaseConfigured } from '../lib/supabase'

/** Running banners, loaded once in the browser (dates always current), newest first. */
export function useRunningBanners(): Banner[] {
  const [items, setItems] = useState<Banner[]>([])
  useEffect(() => {
    if (isSupabaseConfigured) fetchRunningBanners().then(setItems).catch(() => setItems([]))
  }, [])
  return items
}

/** Our own ad in a free place: «add your shop for free» or «your ad here» (never a payment link). */
export function HouseAd({ kind }: { kind: HouseAdKind }) {
  const t = useT()
  const lang = useLang()
  const add = kind === 'add'
  return (
    <Link to={localePath(lang, add ? '/add' : '/advertise')} className={`house-ad house-ad--${kind}`}>
      <span className="house-ad__icon" aria-hidden>{add ? '🏪' : '📣'}</span>
      <span className="house-ad__body">
        <b>{t(add ? 'home.houseAddTitle' : 'home.houseAdTitle')}</b>
        <span>{t(add ? 'home.houseAddText' : 'home.houseAdText')}</span>
      </span>
    </Link>
  )
}

/** One small ad rectangle (4:1) with its title written on it; `house`: what an empty place shows (our own ad), else nothing. Each banner is labelled "إعلان" (EU rules on advertising).
 *  Several banners in the same place slide every 6 seconds; swiping works too. Nothing is shown without banners. */
export function BannerStrip({ items, cta = false, house }: { items: Banner[]; cta?: boolean; house?: HouseAdKind | null }) {
  const t = useT()
  const lang = useLang()
  const [index, setIndex] = useState(0)
  const row = useRef<HTMLDivElement>(null)
  const paused = useRef(false)

  // auto-advance (not for users who prefer reduced motion)
  useEffect(() => {
    if (items.length < 2) return
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => {
      if (paused.current || !row.current) return
      const next = (index + 1) % items.length
      const el = row.current.children[next] as HTMLElement | undefined
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })
    }, 6000)
    return () => clearInterval(id)
  }, [items.length, index])

  if (items.length === 0) {
    return house ? <HouseAd kind={house} /> : null
  }
  const onScroll = () => {
    const el = row.current
    if (!el) return
    const w = el.clientWidth || 1
    setIndex(Math.min(items.length - 1, Math.round(Math.abs(el.scrollLeft) / w)))
  }
  return (
    <section className="banners" aria-label={t('banners.label')}>
      <div className="banners__row" ref={row} onScroll={onScroll}
        onPointerDown={() => { paused.current = true }} onMouseEnter={() => { paused.current = true }} onMouseLeave={() => { paused.current = false }}>
        {items.map((b) => {
          const body = (
            <>
              <img src={bannerImageUrl(b.image_path!)} alt="" loading="lazy" />
              <span className="banner__ad">{t('banners.ad')}</span>
              {b.title.trim() && <span className="banner__title" dir="auto">{b.title}</span>}
            </>
          )
          const shop = shopSlugFromLink(b.link_url)
          if (shop) return <Link key={b.id} className="banner" to={localePath(lang, `/l/${shop}`)}>{body}</Link>
          return b.link_url
            ? <a key={b.id} className="banner" href={b.link_url} target="_blank" rel="sponsored noopener">{body}</a>
            : <div key={b.id} className="banner">{body}</div>
        })}
      </div>
      {(items.length > 1 || cta) && (
        <div className="banners__foot">
          {items.length > 1 && (
            <span className="banners__dots" aria-hidden>{items.map((b, i) => <span key={b.id} className={i === index ? 'on' : ''} />)}</span>
          )}
          {cta && <Link to={localePath(lang, '/advertise')} className="banners__cta">{t('banners.advertise')}</Link>}
        </div>
      )}
    </section>
  )
}
