import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../i18n'
import { guideLang, localePath } from '../i18n/langs'
import { BrunoFace } from '../components/BrunoFace'
import { NEWCOMER_STEPS, type NewcomerLink } from '../data/newcomer'
import { guideBySlug } from '../data/guides'
import { CATEGORIES } from '../data/categories'
import { PAGE_PATH } from '../lib/askBruno'

const KEY = 'dalilak.newcomer'

/** «وصلت جديد؟»: the first steps in Belgium, one by one, each linked to the app's pages. The visitor ticks what is
 *  done (kept on this phone only). Static text, so the page is pre-rendered; the ticks load in the browser. */
export function Component() {
  const t = useT()
  const lang = useLang()
  const [done, setDone] = useState<string[]>([])
  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]) } catch { /* ignore */ }
  }, [])
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id]
    setDone(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }
  const total = NEWCOMER_STEPS.length
  const n = NEWCOMER_STEPS.filter((s) => done.includes(s.id)).length
  const link = (k: NewcomerLink) => {
    if (k.kind === 'page') return { to: PAGE_PATH[k.page], label: t(`bruno.page_${k.page}`) }
    if (k.kind === 'guide') { const g = guideBySlug(k.slug); return { to: `/guide/${k.slug}`, label: `${g?.icon ?? '📄'} ${g?.title[guideLang(lang)] ?? k.slug}` } }
    const icon = CATEGORIES.find((c) => c.slug === k.cat)?.icon ?? ''
    return { to: `/?c=${k.cat}`, label: `${icon} ${t(`categories.${k.cat}`)}` }
  }
  return (
    <section className="stack newcomer">
      <Head><title>{`${t('newcomer.title')} – ${t('app.name')}`}</title><meta name="description" content={t('newcomer.intro')} /></Head>
      <div className="newcomer__hero">
        <BrunoFace size={72} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>{t('newcomer.title')}</h1>
          <p style={{ margin: 0 }}>{t('newcomer.intro')}</p>
        </div>
      </div>
      <div className="newcomer__progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={n} aria-label={t('newcomer.progress', { n, total })}>
        <span className="newcomer__bar"><span style={{ width: `${(n / total) * 100}%` }} /></span>
        <span className="newcomer__count">{t('newcomer.progress', { n, total })}</span>
      </div>
      <ol className="newcomer__steps">
        {NEWCOMER_STEPS.map((s, i) => {
          const isDone = done.includes(s.id)
          return (
            <li key={s.id} className={`card newcomer__step${isDone ? ' is-done' : ''}`}>
              <div className="newcomer__step-head">
                <span className="newcomer__num" aria-hidden>{isDone ? '✓' : i + 1}</span>
                <h2 className="newcomer__step-title"><span aria-hidden>{s.icon}</span> {s.title[guideLang(lang)]}</h2>
              </div>
              <p className="newcomer__text">{s.text[guideLang(lang)]}</p>
              {s.links.length > 0 && (
                <div className="ask-bruno__chips">
                  {s.links.map((k) => { const x = link(k); return <Link key={x.to} className="chip chip--link" to={localePath(lang, x.to)}>{x.label}</Link> })}
                </div>
              )}
              <label className="check newcomer__done"><input type="checkbox" checked={isDone} onChange={() => toggle(s.id)} /> {t('newcomer.done')}</label>
            </li>
          )
        })}
      </ol>
      {n === total && <p className="card newcomer__all">🎉 {t('newcomer.allDone')}</p>}
      <p className="muted" style={{ fontSize: 13 }}>{t('newcomer.disclaimer')}</p>
    </section>
  )
}

export default Component
