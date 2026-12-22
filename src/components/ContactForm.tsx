import { useState, type FormEvent, type ReactNode } from 'react'
import { useLang, useT } from '../i18n'
import { submitForm, type FormKind } from '../lib/forms'
import { parsePrice } from '../lib/fees'
import { NUMERIC_DETAILS, SELLER_TYPES, detailFields, isValuable } from '../lib/adDetails'
import { AD_CATEGORIES, type AdCategory } from '../lib/market'

type Field = { key: string; required?: boolean; type?: 'text' | 'email' | 'tel' | 'textarea' | 'checkbox' | 'price' | 'number' | 'select'; label?: string; options?: { value: string; label: string }[] }

/** Feedback has its own short page (pages/Feedback.tsx). */
type ContactFormKind = Exclude<FormKind, 'feedback'>

/** Which fields each form has (stored as-is in contact_messages.data). */
const FORMS: Record<ContactFormKind, Field[]> = {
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
    { key: 'adTerms', type: 'checkbox', required: true },
  ],
  sell: [
    { key: 'sellCategory', required: true, type: 'select', options: AD_CATEGORIES.map((c) => ({ value: c.slug, label: `adCategories.${c.slug}` })) },
    { key: 'sellerType', required: true, type: 'select', options: SELLER_TYPES.map((v) => ({ value: v, label: `market.seller_${v}` })) },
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

/** The sell form asks for the details of the chosen section (restaurant, property, car…), and for real photos when the
 *  ad is worth a lot (migration 0026 refuses it without photos). */
function sellFields(category: AdCategory | '', price: number | null): Field[] {
  const extra: Field[] = category ? detailFields(category).map((k) => ({ key: `d_${k}`, type: NUMERIC_DETAILS.has(k) ? 'number' : 'text' })) : []
  const photos: Field[] = category && isValuable(category, price) ? [{ key: 'hasPhotos', type: 'checkbox', required: true }] : []
  const video: Field[] = category === 'business' ? [{ key: 'saleVideo', type: 'checkbox' }] : []
  return FORMS.sell.flatMap((f) => (f.key === 'name' ? [...extra, ...photos, f] : f.key === 'terms' ? [...video, f] : [f]))
}

const AUTOCOMPLETE: Record<string, string> = { name: 'name', email: 'email', phone: 'tel' }

/** A short form that is sent to Yousef's email (no WhatsApp). At least an email or a phone is needed to reply. */
export function ContactForm({ kind, hidden = {}, defaults = {}, extra }: {
  kind: ContactFormKind; hidden?: Record<string, string>; defaults?: Record<string, string>
  /** Shown just above the send button (e.g. the live fee on the sell form). */
  extra?: ReactNode
}) {
  const t = useT()
  const lang = useLang()
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState('')
  const [sell, setSell] = useState<{ category: AdCategory | ''; price: number | null }>({ category: (defaults.sellCategory ?? '') as AdCategory | '', price: null })
  const fields = kind === 'sell' ? sellFields(sell.category, sell.price) : FORMS[kind]

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (fd.get('bot-field')) return // a bot filled the hidden field
    const data: Record<string, string> = { ...hidden, lang, page: window.location.href }
    for (const f of fields) {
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
      {fields.map((f) => {
        const label = t(`form.${f.label ?? f.key}`)
        if (f.type === 'checkbox') {
          return (
            <label key={f.key} className={`check${f.key === 'terms' ? ' check--terms' : ''}`}>
              <input type="checkbox" name={f.key} value="yes" required={f.required} /> {label}{f.required ? ' *' : ''}
            </label>
          )
        }
        if (f.type === 'select') {
          return (
            <label key={f.key}>
              <span>{label}{f.required ? ' *' : ''}</span>
              <select name={f.key} required={f.required} defaultValue={defaults[f.key] ?? ''}
                onChange={(e) => { if (f.key === 'sellCategory') setSell((s) => ({ ...s, category: e.target.value as AdCategory | '' })) }}>
                <option value="">{t('form.choose')}</option>
                {f.options!.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
              </select>
            </label>
          )
        }
        return (
          <label key={f.key}>
            <span>{label}{f.required ? ' *' : ''}</span>
            {f.type === 'textarea'
              ? <textarea name={f.key} rows={4} required={f.required} dir="auto" defaultValue={defaults[f.key]} />
              : <input name={f.key} type={f.type === 'price' || f.type === 'number' ? 'text' : f.type ?? 'text'} required={f.required} autoComplete={AUTOCOMPLETE[f.key] ?? 'off'}
                  defaultValue={defaults[f.key]} dir={f.type === 'email' || f.type === 'tel' || f.type === 'price' || f.type === 'number' ? 'ltr' : 'auto'}
                  inputMode={f.type === 'tel' ? 'tel' : f.type === 'price' || f.type === 'number' ? 'decimal' : undefined}
                  maxLength={f.key.startsWith('d_') ? 200 : undefined}
                  onInput={f.key === 'price' && kind === 'sell' ? (e) => { const v = parsePrice(e.currentTarget.value); setSell((s) => ({ ...s, price: v })) } : undefined}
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
