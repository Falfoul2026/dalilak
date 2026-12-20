import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLang, useT } from '../i18n'
import { localePath } from '../i18n/langs'
import { BrunoFace } from '../components/BrunoFace'
import { submitVerifiedReview } from '../lib/reviews'

/** «قيّم زيارتك»: a verified review. The customer gives the code of their visit (booking check-in code or coupon),
 *  stars and a few words. The server checks the visit; Yousef approves before it is public. */
export function Component() {
  const t = useT()
  const lang = useLang()
  const [params] = useSearchParams()
  const [code, setCode] = useState('')
  const [stars, setStars] = useState(0)
  const [body, setBody] = useState('')
  const [name, setName] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [err, setErr] = useState('')
  const [shop, setShop] = useState<{ listing: string; slug: string } | null>(null)
  useEffect(() => { setCode(params.get('code') ?? '') }, [params])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!stars) { setErr(t('review.err_bad_stars')); return }
    setState('sending'); setErr('')
    try {
      setShop(await submitVerifiedReview(code, stars, body, name))
      setState('done')
    } catch (x) {
      setErr(t(`review.err_${(x as Error).message}`))
      setState('idle')
    }
  }

  return (
    <section className="stack review-page">
      <div className="review-page__head">
        <BrunoFace size={64} />
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>{t('review.title')}</h1>
          <p className="muted" style={{ margin: 0 }}>{t('review.intro')}</p>
        </div>
      </div>
      {state === 'done' ? (
        <div className="card stack">
          <p style={{ margin: 0 }}>✅ {t('review.thanks', { shop: shop?.listing ?? '' })}</p>
          {shop && <Link className="btn btn--block" to={localePath(lang, `/l/${shop.slug}`)}>{t('review.backToShop')}</Link>}
        </div>
      ) : (
        <form className="card form" onSubmit={(e) => void send(e)}>
          <label>{t('review.code')}
            <input dir="ltr" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="DALILAK-B-K7MQ2P" autoComplete="off" />
          </label>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('review.codeHint')}</p>
          <fieldset className="star-pick">
            <legend>{t('review.stars')}</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={stars >= n} aria-label={t('review.starN', { n })} onClick={() => setStars(n)}>★</button>
            ))}
          </fieldset>
          <label>{t('review.body')}
            <textarea dir="auto" rows={4} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('review.bodyHint')} />
          </label>
          <label>{t('review.name')}
            <input dir="auto" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('review.nameHint')} />
          </label>
          {err && <p className="form__msg form__msg--error" role="alert">{err}</p>}
          <button className="btn btn--block" disabled={state === 'sending'}>{state === 'sending' ? t('review.sending') : t('review.send')}</button>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('review.moderation')}</p>
        </form>
      )}
    </section>
  )
}

export default Component
