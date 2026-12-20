import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { Empty, ErrorBox, Loading } from '../../components/ListState'
import { PostCard } from '../../components/PostCard'
import { fetchPosts, type Post, type PostKind } from '../../lib/posts'
import { isSupabaseConfigured } from '../../lib/supabase'

/** «وظائف» and «فعاليات»: loaded in the browser (never pre-rendered), filter by city text. */
function PostsPage({ kind }: { kind: PostKind }) {
  const t = useT()
  const lang = useLang()
  const [params] = useSearchParams()
  const openId = Number(params.get('id')) || null
  const [rows, setRows] = useState<Post[] | null>(isSupabaseConfigured ? null : [])
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const [city, setCity] = useState('')
  useEffect(() => {
    if (!isSupabaseConfigured) return
    setError(false)
    fetchPosts(kind).then(setRows).catch(() => setError(true))
  }, [kind, tick])
  useEffect(() => {
    if (openId && rows?.length) document.getElementById(`post-${openId}`)?.scrollIntoView({ block: 'start' })
  }, [openId, rows])
  const cities = useMemo(() => [...new Set((rows ?? []).map((p) => p.city))].sort((a, b) => a.localeCompare(b)), [rows])
  const shown = (rows ?? []).filter((p) => !city || p.city === city)
  const k = kind === 'job' ? 'jobs' : 'events'

  return (
    <>
      <Head>
        <title>{`${t(`posts.${k}Title`)} | ${t('app.name')}`}</title>
        <meta name="description" content={t(`posts.${k}Desc`)} />
      </Head>
      <h1 className="page-title">{kind === 'job' ? '💼' : '📅'} {t(`posts.${k}Title`)}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{t(`posts.${k}Desc`)}</p>
      {cities.length > 1 && (
        <select className="select" value={city} onChange={(e) => setCity(e.target.value)} aria-label={t('posts.city')}>
          <option value="">{t('posts.allCities')}</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      )}
      <section className="stack" style={{ marginTop: 12 }}>
        {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} />
          : rows === null ? <Loading />
          : shown.length === 0 ? <Empty text={t(`posts.${k}Empty`)} />
          : shown.map((p) => <PostCard key={p.id} p={p} open={p.id === openId} />)}
      </section>
      <p className="muted" style={{ marginTop: 16 }}>
        {t(`posts.${k}Add`)} <Link to={localePath(lang, '/advertise')}>{t('posts.contactUs')}</Link>
      </p>
    </>
  )
}

export const Jobs = () => <PostsPage kind="job" />
export const Events = () => <PostsPage kind="event" />
