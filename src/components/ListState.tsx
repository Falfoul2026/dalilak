import { useT } from '../i18n'
import { BrunoFace } from './BrunoFace'

export function Loading({ text }: { text?: string }) {
  const t = useT()
  const label = t('list.loading')
  return (
    <div className="stack" aria-busy="true" aria-label={text ?? label}>
      <p className="bruno-loading muted"><BrunoFace size={40} className="bruno-face--bob" />{text ?? t('bruno.loading')}</p>
      {[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}
    </div>
  )
}

export function ErrorBox({ onRetry, text }: { onRetry: () => void; text?: string }) {
  const t = useT()
  return (
    <div className="card" role="alert">
      <p style={{ marginTop: 0 }}>{text ?? t('list.error')}</p>
      <button type="button" className="btn" onClick={onRetry}>{t('list.retry')}</button>
    </div>
  )
}

/** Nothing to show: Bruno shrugs with the message. */
export const Empty = ({ text }: { text: string }) => (
  <div className="card muted bruno-empty"><BrunoFace size={64} /><span>{text}</span></div>
)

/** A section without content yet: «قريباً» instead of an empty list. */
export function ComingSoon({ text }: { text: string }) {
  const t = useT()
  return (
    <div className="card bruno-empty">
      <BrunoFace size={56} />
      <span><b>{t('common.soonTitle')}</b><br /><span className="muted">{text}</span></span>
    </div>
  )
}
