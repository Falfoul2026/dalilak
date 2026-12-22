import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { localePath } from '../../i18n/langs'
import { ProvinceSelect } from '../../components/Filters'
import { ComingSoon, Empty, ErrorBox, Loading } from '../../components/ListState'
import { inRegion, unknownCities } from '../../data/cities'
import { PostCard } from '../../components/PostCard'
import { fetchPosts, type Post, type PostKind } from '../../lib/posts'
import { inCountry, useCountry } from '../../lib/country'
import { isSupabaseConfigured } from '../../lib/supabase'

/** «وظائف» and «فعاليات»: loaded in the browser (never pre-rendered), same city filter as everywhere. An empty section says «قريباً». */
function PostsPage({ kind }: { kind: PostKind }) {
  const t = useT()
  const lang = useLang()
  const [params] = useSearchParams()
  const openId = Number(params.get('id')) || null
  const country = useCountry()
  const [all, setAll] = useState<Post[] | null>(isSupabaseConfigured ? null : [])
  // A shared link opens its post in any country.
  const rows = useMemo(() => all?.filter((p) => inCountry(p.city, country) || p.id === openId) ?? null, [all, country, openId])
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const [region, setRegion] = useState<string | null>(null)
  useEffect(() => {
    if (!isSupabaseConfigured) return
    setError(false)
    fetchPosts(kind).then(setAll).catch(() => setError(true))
  }, [kind, tick])
  useEffect(() => {
    if (openId && rows?.length) document.getElementById(`post-${openId}`)?.scrollIntoView({ block: 'start' })
  }, [openId, rows])
  const extra = useMemo(() => unknownCities((rows ?? []).map((p) => p.city)), [rows])
  const shown = (rows ?? []).filter((p) => inRegion(p.city, region))
  const k = kind === 'job' ? 'jobs' : 'events'

  return (
    <>
      <Head>
        <title>{`${t(`posts.${k}Title`)} | ${t('app.name')}`}</title>
        <meta name="description" content={t(`posts.${k}Desc`)} />
      </Head>
      <h1 className="page-title">{kind === 'job' ? '💼' : '📅'} {t(`posts.${k}Title`)}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{t(`posts.${k}Desc`)}</p>
      {rows && rows.length > 0 && <ProvinceSelect id="post-region" value={region} onChange={setRegion} extra={extra} />}
      <section className="stack" style={{ marginTop: 12 }}>
        {error ? <ErrorBox onRetry={() => setTick((n) => n + 1)} />
          : rows === null ? <Loading />
          : rows.length === 0 ? <ComingSoon text={t(`posts.${k}Soon`)} />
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
