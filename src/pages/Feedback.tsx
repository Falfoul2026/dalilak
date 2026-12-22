import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { BrunoFace } from '../components/BrunoFace'
import { OPERATOR } from '../data/operator'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { FEEDBACK_TOPICS, contactFields, submitForm, type FeedbackTopic } from '../lib/forms'
import { isNativeApp } from '../lib/platform'

/** «ملاحظاتك»: anyone says what is broken, missing or disliked. Only the message is required (no name, email or phone).
 *  It reaches Yousef in /admin/messages and by email, with the page the visitor came from. */
export function Component() {
  const t = useT()
  const lang = useLang()
  const from = (useLocation().state as { from?: string } | null)?.from
  const [topic, setTopic] = useState<FeedbackTopic | null>(null)
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState(false)

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (fd.get('bot-field')) return // a bot filled the hidden field
    setState('sending')
    setError(false)
    try {
      await submitForm('feedback', {
        ...(topic ? { topic } : {}),
        message: String(fd.get('message')).trim(),
        ...contactFields(String(fd.get('contact') ?? '')),
        ...(from ? { from } : {}),
        via: isNativeApp() ? 'app' : 'web',
        lang,
      })
      setState('sent')
    } catch {
      setState('idle')
      setError(true)
    }
  }

  return (
    <section className="stack">
      <Head>
        <title>{`${t('feedback.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('feedback.intro')} />
      </Head>
      <div className="review-page__head">
        <BrunoFace size={64} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>{t('feedback.title')}</h1>
          <p className="muted" style={{ margin: 0 }}>{t('feedback.intro')}</p>
        </div>
      </div>
      {state === 'sent' ? (
        <div className="card stack form__done" role="status">
          <b>{t('feedback.sent')}</b>
          <p className="muted" style={{ margin: 0 }}>{t('feedback.sentSub')}</p>
          <button type="button" className="btn btn--ghost" onClick={() => { setTopic(null); setState('idle') }}>{t('feedback.another')}</button>
          <Link className="btn" to={localePath(lang, '/')}>{t('nav.home')}</Link>
        </div>
      ) : (
        <form className="form card" onSubmit={(e) => void send(e)}>
          <p className="visually-hidden" aria-hidden>
            <label>Do not fill this: <input name="bot-field" tabIndex={-1} autoComplete="off" /></label>
          </p>
          <div className="feedback-topics" role="group" aria-label={t('feedback.title')}>
            {FEEDBACK_TOPICS.map((k) => (
              <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(topic === k ? null : k)}>{t(`feedback.topic_${k}`)}</button>
            ))}
          </div>
          <label>
            <span>{t('feedback.message')} *</span>
            <textarea name="message" rows={5} required minLength={2} maxLength={2000} dir="auto" placeholder={t('feedback.messageHint')} />
          </label>
          <label>
            <span>{t('feedback.contact')}</span>
            <input name="contact" maxLength={200} dir="auto" autoComplete="off" />
          </label>
          {error && (
            <p className="form__error" role="alert">
              {t('form.error')} <a href={`mailto:${OPERATOR.email}`} dir="ltr">{OPERATOR.email}</a>
            </p>
          )}
          <button className="btn btn--block" type="submit" disabled={state === 'sending'}>{state === 'sending' ? t('form.sending') : t('form.send')}</button>
        </form>
      )}
    </section>
  )
}

export default Component
