import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { cityLabel } from '../data/cities'
import { localePath } from '../i18n/langs'
import { formatDay } from '../lib/format'
import { trText } from '../lib/i18nText'
import { publicUrl } from '../lib/native'
import { safeLink, type Post } from '../lib/posts'
import { whatsappShareUrl } from '../lib/share'
import { ContactForm } from './ContactForm'
import { IconWhatsapp } from './Icons'
import { TranslateLink } from './TranslateLink'

/** One job or event. Opens in place (details, apply form for jobs); `open` when it was shared with ?id=. */
export function PostCard({ p, open: startOpen = false }: { p: Post; open?: boolean }) {
  const t = useT()
  const lang = useLang()
  const [open, setOpen] = useState(startOpen)
  const path = `/${p.kind === 'job' ? 'jobs' : 'events'}?id=${p.id}`
  const url = publicUrl(localePath(lang, path.split('?')[0])) + `?id=${p.id}`
  const when = p.kind === 'event'
    ? (p.starts_on === p.ends_on ? formatDay(p.starts_on, lang) : t('offers.dates', { from: formatDay(p.starts_on, lang), to: formatDay(p.ends_on, lang) }))
    : null
  const city = cityLabel(p.city, lang)
  const link = safeLink(p.link_url)
  const shop = p.listing?.status === 'active' ? p.listing : null
  const title = trText(p.i18n, 'title', p.title, lang)
  const description = trText(p.i18n, 'description', p.description, lang)
  const shareText = p.kind === 'job'
    ? t('posts.shareJob', { title, city })
    : t('posts.shareEvent', { title, city, date: when ?? '' })
  return (
    <article className="card post-card" id={`post-${p.id}`}>
      <button type="button" className="post-card__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="post-card__icon" aria-hidden>{p.kind === 'job' ? '💼' : p.is_ramadan ? '🌙' : '📅'}</span>
        <span className="post-card__main">
          <b dir="auto">{title}</b>
          <span className="muted">
            {[p.kind === 'job' ? p.employer : when, trText(p.i18n, 'time_text', p.time_text, lang), city].filter(Boolean).join(' · ')}
          </span>
        </span>
      </button>
      {open && (
        <div className="post-card__body stack">
          {description && <p dir="auto" style={{ margin: 0, whiteSpace: 'pre-line' }}>{description}</p>}
          <TranslateLink text={`${title}\n${description}`.trim()} />
          {p.place && <p style={{ margin: 0 }}>📍 <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.place}, ${p.city}`)}`} target="_blank" rel="noopener" dir="auto">{p.place}</a></p>}
          {shop && <p style={{ margin: 0 }}>🏪 <Link to={localePath(lang, `/l/${shop.slug}`)} dir="auto">{shop.name}</Link></p>}
          {link && <p style={{ margin: 0 }}><a href={link} target="_blank" rel="noopener">{t('posts.moreInfo')} ↗</a></p>}
          <a className="btn btn--ghost post-card__wa" href={whatsappShareUrl(shareText, url)} target="_blank" rel="noopener">
            <IconWhatsapp size={18} /> {t('posts.share')}
          </a>
          {p.kind === 'job' && (
            <div>
              <h3 className="section-title" style={{ fontSize: 16 }}>{t('posts.apply')}</h3>
              <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>{t('posts.applyNote')}</p>
              <ContactForm kind="job-apply" hidden={{ job: `#${p.id} ${p.title}${p.employer ? ` – ${p.employer}` : ''}`, jobUrl: url }} />
            </div>
          )}
        </div>
      )}
    </article>
  )
}
