import { Link, useParams } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { guideLang, localePath } from '../../i18n/langs'
import { GUIDES, guideBySlug } from '../../data/guides'
import { backArrow } from '../../lib/format'

/** «دليل المعاملات»: the list of guides. Static content, pre-rendered in every language. */
export function GuideList() {
  const t = useT()
  const lang = useLang()
  return (
    <>
      <Head>
        <title>{`${t('guide.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('guide.desc')} />
      </Head>
      <h1 className="page-title">📄 {t('guide.title')}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{t('guide.desc')}</p>
      <ul className="tile-list">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link to={localePath(lang, `/guide/${g.slug}`)} className="tile">
              <span className="tile__icon" aria-hidden>{g.icon}</span>
              <span className="tile__title">{g.title[guideLang(lang)]}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to={localePath(lang, '/numbers')} className="tile">
            <span className="tile__icon" aria-hidden>☎️</span>
            <span className="tile__title">{t('numbers.title')}</span>
          </Link>
        </li>
      </ul>
      <p className="muted" style={{ fontSize: 13 }}>{t('guide.disclaimer')}</p>
    </>
  )
}

export function getStaticPaths() {
  return GUIDES.map((g) => `guide/${g.slug}`)
}

/** One guide: steps and official links. */
export function Component() {
  const t = useT()
  const lang = useLang()
  const { slug = '' } = useParams()
  const g = guideBySlug(slug)
  if (!g) return <section><h1 className="page-title">{t('notFound.title')}</h1><Link to={localePath(lang, '/guide')}>{t('guide.title')}</Link></section>
  return (
    <article>
      <Head>
        <title>{`${g.title[guideLang(lang)]} | ${t('guide.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={g.intro[guideLang(lang)].slice(0, 155)} />
      </Head>
      <p style={{ margin: 0 }}><Link to={localePath(lang, '/guide')}>{backArrow(lang)} {t('guide.title')}</Link></p>
      <h1 className="page-title">{g.icon} {g.title[guideLang(lang)]}</h1>
      <p>{g.intro[guideLang(lang)]}</p>
      <ol className="card guide-steps">
        {g.steps[guideLang(lang)].map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <section className="stack" style={{ marginTop: 12 }}>
        <h2 className="section-title">{t('guide.official')}</h2>
        <ul className="guide-links">
          {g.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noopener">{l.label[guideLang(lang)]} ↗</a></li>)}
        </ul>
      </section>
      <p className="muted" style={{ fontSize: 13 }}>{t('guide.disclaimer')}</p>
    </article>
  )
}

export default Component
