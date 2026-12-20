import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../i18n'
import { EMBASSIES, NUMBERS, embassyMapUrl, formatTel } from '../data/numbers'
import { IconPhone } from '../components/Icons'

/** «أرقام مهمة»: one tap to call. Static, pre-rendered in every language. */
export function Component() {
  const t = useT()
  const lang = useLang()
  return (
    <>
      <Head>
        <title>{`${t('numbers.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('numbers.desc')} />
      </Head>
      <h1 className="page-title">☎️ {t('numbers.title')}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{t('numbers.desc')}</p>
      <ul className="number-list">
        {NUMBERS.map((n) => (
          <li key={n.tel}>
            <a href={`tel:${n.tel}`} className={`number${n.urgent ? ' number--urgent' : ''}`}>
              <span className="number__tel" dir="ltr">{formatTel(n.tel)}</span>
              <span className="number__body">
                <b>{n.label[lang]}</b>
                {n.note && <span className="muted">{n.note[lang]}</span>}
              </span>
              <IconPhone size={20} />
            </a>
          </li>
        ))}
      </ul>
      <h2 className="section-title" style={{ marginTop: 20 }}>🏳️ {t('numbers.embassies')}</h2>
      <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>{t('numbers.embassiesNote')}</p>
      <ul className="chips chips--wrap">
        {EMBASSIES.map((e) => (
          <li key={e.q} style={{ listStyle: 'none' }}>
            <a className="chip" href={embassyMapUrl(e.q)} target="_blank" rel="noopener">{e.name[lang]}</a>
          </li>
        ))}
      </ul>
    </>
  )
}

export default Component
