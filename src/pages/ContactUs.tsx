import { Head } from 'vite-react-ssg'
import { Link } from 'react-router-dom'
import { OperatorBox } from '../components/OperatorBox'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'

/** «تواصل معنا»: the email address, who runs Dalilak, and the right form for each subject. */
export function Component() {
  const t = useT()
  const lang = useLang()
  return (
    <section className="stack">
      <Head>
        <title>{`${t('contactPage.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('contactPage.intro')} />
      </Head>
      <h1 className="page-title">{t('contactPage.title')}</h1>
      <p style={{ margin: 0 }}>{t('contactPage.intro')}</p>
      <div className="card stack">
        <Link to={localePath(lang, '/feedback')}>💬 {t('feedback.title')}</Link>
        <Link to={localePath(lang, '/add')}>🏪 {t('contact.title')}</Link>
        <Link to={localePath(lang, '/advertise')}>📣 {t('banners.pageTitle')}</Link>
        <Link to={localePath(lang, '/report')}>⚠️ {t('contact.reportLink')}</Link>
      </div>
      <OperatorBox />
    </section>
  )
}

export default Component
