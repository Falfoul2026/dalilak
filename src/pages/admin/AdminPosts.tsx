import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { MissingTranslations } from '../../components/TranslationsBox'
import { AdminGate } from '../../components/AdminGate'
import { AdminTabs } from '../../components/AdminTabs'
import { ErrorBox, Loading } from '../../components/ListState'
import { adminAllPosts } from '../../lib/admin'
import { visiblePosts, type Post } from '../../lib/posts'

export function Component() {
  return <AdminGate><AdminPosts /></AdminGate>
}

/** Jobs and events for the admin: visible ones first. */
function AdminPosts() {
  const t = useT()
  const lang = useLang()
  const [items, setItems] = useState<Post[] | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    setError('')
    adminAllPosts().then(setItems).catch((e) => setError((e as Error).message))
  }, [tick])
  const visible = new Set(visiblePosts(items ?? []).map((p) => p.id))
  const sorted = [...(items ?? [])].sort((a, b) => Number(visible.has(b.id)) - Number(visible.has(a.id)) || b.starts_on.localeCompare(a.starts_on))
  return (
    <section className="stack">
      <AdminTabs active="posts" />
      <div className="form__row">
        <Link className="btn" to={`${localePath(lang, '/admin/posts/new')}?kind=job`}>+ {t('admin.addJob')}</Link>
        <Link className="btn" to={`${localePath(lang, '/admin/posts/new')}?kind=event`}>+ {t('admin.addEvent')}</Link>
      </div>
      {error ? <><p className="form__error">{t('admin.error', { msg: error })}</p><ErrorBox onRetry={() => setTick((n) => n + 1)} /></> : items === null ? <Loading /> : (
        <ul className="admin-list">
          {sorted.map((p) => (
            <li key={p.id} className="admin-row">
              <span className="admin-thumb" aria-hidden>{p.kind === 'job' ? '💼' : p.is_ramadan ? '🌙' : '📅'}</span>
              <Link to={localePath(lang, `/admin/posts/${p.id}`)} className="admin-row__main">
                <b dir="auto">{p.title}</b>
                <span dir="auto">{[p.employer, p.city].filter(Boolean).join(' · ')}</span>
                <span className="muted" dir="ltr">{p.starts_on} → {p.ends_on}</span>
                <span className="admin-row__tags"><span className={`badge ${visible.has(p.id) ? 'badge--verified' : 'badge--verify'}`}>{t(visible.has(p.id) ? 'admin.postVisible' : 'admin.postHidden')}</span><MissingTranslations i18n={p.i18n} fields={{ title: p.title, description: p.description }} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default Component
