import { useState, type FormEvent, type ReactNode } from 'react'
import { useLang, useT } from '../i18n'
import { submitForm, type FormKind } from '../lib/forms'
import { parsePrice } from '../lib/fees'

type Field = { key: string; required?: boolean; type?: 'text' | 'email' | 'tel' | 'textarea' | 'checkbox' | 'price'; label?: string }

/** Which fields each form has (stored as-is in contact_messages.data). */
const FORMS: Record<FormKind, Field[]> = {
  'add-shop': [
    { key: 'shopName', required: true }, { key: 'city', required: true }, { key: 'name', required: true },
    { key: 'email', type: 'email' }, { key: 'phone', type: 'tel' },
    { key: 'featured', type: 'checkbox' }, { key: 'message', type: 'textarea' },
  ],
  report: [
    { key: 'shopName', required: true }, { key: 'message', type: 'textarea', required: true, label: 'whatWrong' },
    { key: 'name', required: true }, { key: 'email', type: 'email' }, { key: 'phone', type: 'tel' },
  ],
  advertise: [
    { key: 'business', required: true }, { key: 'pkgVideo', type: 'checkbox' }, { key: 'pkgApp', type: 'checkbox' }, { key: 'pkgBundle', type: 'checkbox' }, { key: 'pkgPick', type: 'checkbox' }, { key: 'pkgSub', type: 'checkbox' }, { key: 'name', required: true },
    { key: 'email', type: 'email' }, { key: 'phone', type: 'tel' }, { key: 'message', type: 'textarea' },
  ],
  sell: [
    { key: 'whatSell', required: true }, { key: 'city', required: true }, { key: 'price', required: true, type: 'price', label: 'askingPrice' },
    { key: 'name', required: true }, { key: 'email', type: 'email' }, { key: 'phone', type: 'tel' }, { key: 'message', type: 'textarea' },
    { key: 'boost', type: 'checkbox' }, { key: 'terms', type: 'checkbox', required: true },
  ],
  'ad-interest': [
    { key: 'name', required: true }, { key: 'email', type: 'email' }, { key: 'phone', type: 'tel' }, { key: 'message', type: 'textarea' },
  ],
  'job-apply': [
    { key: 'name', required: true }, { key: 'phone', type: 'tel' }, { key: 'email', type: 'email' },
    { key: 'message', type: 'textarea', label: 'aboutYou' },
  ],
}

const AUTOCOMPLETE: Record<string, string> = { name: 'name', email: 'email', phone: 'tel' }

/** A short form that is sent to Yousef's email (no WhatsApp). At least an email or a phone is needed to reply. */
export function ContactForm({ kind, hidden = {}, defaults = {}, extra }: {
  kind: FormKind; hidden?: Record<string, string>; defaults?: Record<string, string>
  /** Shown just above the send button (e.g. the live fee on the sell form). */
  extra?: ReactNode
}) {
  const t = useT()
  const lang = useLang()
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (fd.get('bot-field')) return // a bot filled the hidden field
    const data: Record<string, string> = { ...hidden, lang, page: window.location.href }
    for (const f of FORMS[kind]) {
      const v = fd.get(f.key)
      if (v !== null && String(v).trim()) data[f.key] = f.type === 'price' ? String(parsePrice(String(v)) ?? String(v).trim()) : String(v).trim()
    }
    if (!data.email && !data.phone) { setError(t('form.needContact')); return }
    setError('')
    setState('sending')
    try {
      await submitForm(kind, data)
      setState('sent')
    } catch (err) {
      setState('idle')
      const m = (err as Error).message ?? ''
      setError(m.includes('terms_needed') ? t('form.termsNeeded') : m.includes('price_needed') ? t('form.priceNeeded') : t('form.error'))
    }
  }

  if (state === 'sent') {
    return (
      <div className="card form__done" role="status">
        <b>{t('form.sent')}</b>
        <p className="muted" style={{ margin: '4px 0 0' }}>{t('form.sentSub')}</p>
      </div>
    )
  }

  return (
    <form className="form card" onSubmit={onSubmit} noValidate={false}>
      <p className="visually-hidden" aria-hidden>
        <label>Do not fill this: <input name="bot-field" tabIndex={-1} autoComplete="off" /></label>
      </p>
      {FORMS[kind].map((f) => {
        const label = t(`form.${f.label ?? f.key}`)
        if (f.type === 'checkbox') {
          return (
            <label key={f.key} className={`check${f.key === 'terms' ? ' check--terms' : ''}`}>
              <input type="checkbox" name={f.key} value="yes" required={f.required} /> {label}{f.required ? ' *' : ''}
            </label>
          )
        }
        return (
          <label key={f.key}>
            <span>{label}{f.required ? ' *' : ''}</span>
            {f.type === 'textarea'
              ? <textarea name={f.key} rows={4} required={f.required} dir="auto" defaultValue={defaults[f.key]} />
              : <input name={f.key} type={f.type === 'price' ? 'text' : f.type ?? 'text'} required={f.required} autoComplete={AUTOCOMPLETE[f.key] ?? 'off'}
                  defaultValue={defaults[f.key]} dir={f.type === 'email' || f.type === 'tel' || f.type === 'price' ? 'ltr' : 'auto'}
                  inputMode={f.type === 'tel' ? 'tel' : f.type === 'price' ? 'decimal' : undefined}
                  pattern={f.type === 'price' ? '[0-9 .,€]{1,15}' : undefined} placeholder={f.type === 'price' ? '8500' : undefined} />}
          </label>
        )
      })}
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('form.replyHint')}</p>
      {extra}
      {error && <p className="form__error" role="alert">{error}</p>}
      <button className="btn btn--block" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? t('form.sending') : t('form.send')}
      </button>
    </form>
  )
}
