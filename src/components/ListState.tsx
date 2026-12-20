import { useT } from '../i18n'

export function Loading({ text }: { text?: string }) {
  const label = useT()('list.loading')
  return (
    <div className="stack" aria-busy="true" aria-label={text ?? label}>
      {text && <p className="muted" style={{ margin: 0 }}>{text}</p>}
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

export const Empty = ({ text }: { text: string }) => <div className="card muted">{text}</div>
