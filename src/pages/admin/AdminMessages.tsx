import { useEffect, useState } from 'react'
import { useLang, useT } from '../../i18n'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { ErrorBox, Loading } from '../../components/ListState'
import { adminMessages, adminSetMessageHandled, type ContactMessage } from '../../lib/admin'
import { formatDate, telHref } from '../../lib/format'

export function Component() {
  return <AdminGate><AdminMessages /></AdminGate>
}

/** Field order in a message card; anything else follows. */
const ORDER = ['topic', 'shopName', 'business', 'sellCategory', 'whatSell', 'sellerType', 'ad', 'city', 'price', 'name', 'email', 'phone', 'featured', 'message', 'shopUrl', 'adUrl', 'from', 'via']
const HIDDEN = new Set(['lang', 'page'])

/** Contact form messages (add shop, report, advertise, sell, ad interest, job application) and feedback, newest first. */
function AdminMessages() {
  const t = useT()
  const lang = useLang()
  const [items, setItems] = useState<ContactMessage[] | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const [showDone, setShowDone] = useState(false)
  const [onlyFeedback, setOnlyFeedback] = useState(false)
  useEffect(() => {
    setError('')
    adminMessages().then(setItems).catch((e) => setError((e as Error).message))
  }, [tick])

  const toggle = async (m: ContactMessage) => {
    try {
      await adminSetMessageHandled(m.id, !m.handled)
      setItems((prev) => prev?.map((x) => (x.id === m.id ? { ...x, handled: !m.handled } : x)) ?? null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const shown = (items ?? []).filter((m) => (showDone || !m.handled) && (!onlyFeedback || m.kind === 'feedback'))
  const feedbackCount = (items ?? []).filter((m) => m.kind === 'feedback').length
  return (
    <section className="stack">
      <AdminTabs active="messages" />
      <p className="muted" style={{ margin: 0 }}>{t('admin.messagesNote')}</p>
      {error ? <><p className="form__error">{t('admin.error', { msg: error })}</p><ErrorBox onRetry={() => setTick((n) => n + 1)} /></> : items === null ? <Loading /> : (
        <>
          <div className="segmented">
            <button type="button" aria-pressed={!onlyFeedback} onClick={() => setOnlyFeedback(false)}>{t('admin.allMessages')}</button>
            <button type="button" aria-pressed={onlyFeedback} onClick={() => setOnlyFeedback(true)}>{t('admin.form_feedback')} ({feedbackCount})</button>
          </div>
          <label className="check"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />{t('admin.showHandled')}</label>
          {shown.length === 0 && <div className="card muted">{t('admin.noMessages')}</div>}
          <ul className="admin-list">
            {shown.map((m) => {
              const keys = Object.keys(m.data).filter((k) => !HIDDEN.has(k))
                .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99))
              return (
                <li key={m.id} className={`card stack message${m.handled ? ' message--done' : ''}`} style={{ gap: 6 }}>
                  <div className="section-head" style={{ margin: 0 }}>
                    <b>{t(`admin.form_${m.kind.replace('-', '_')}`)}</b>
                    <span className="muted" style={{ fontSize: 13 }}>{formatDate(m.created_at, lang)}</span>
                  </div>
                  <dl className="message__fields">
                    {keys.map((k) => (
                      <div key={k}>
                        <dt>{m.kind === 'feedback' && ['topic', 'message', 'from', 'via'].includes(k) ? t(`feedback.${k}`) : t(`form.${k === 'message' && m.kind === 'report' ? 'whatWrong' : k}`, { defaultValue: k })}</dt>
                        <dd dir="auto">
                          {k === 'email' ? <a href={`mailto:${m.data[k]}`} dir="ltr">{m.data[k]}</a>
                            : k === 'phone' ? <a href={telHref(m.data[k])} dir="ltr">{m.data[k]}</a>
                            : /^https?:\/\//.test(m.data[k]) ? <a href={m.data[k]} target="_blank" rel="noopener" dir="ltr">{m.data[k]}</a>
                            : k === 'sellCategory' ? t(`adCategories.${m.data[k]}`, { defaultValue: m.data[k] })
                            : k === 'sellerType' ? t(`market.seller_${m.data[k]}`, { defaultValue: m.data[k] })
                            : k === 'topic' || k === 'via' ? t(`feedback.${k}_${m.data[k]}`, { defaultValue: m.data[k] })
                            : m.data[k]}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <button type="button" className={`btn${m.handled ? ' btn--ghost' : ''}`} onClick={() => void toggle(m)}>
                    {m.handled ? t('admin.markUnhandled') : `✓ ${t('admin.markHandled')}`}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

export default Component
