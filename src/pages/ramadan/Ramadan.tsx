import { useEffect, useMemo, useState } from 'react'
import { Head } from 'vite-react-ssg'
import { useLang, useT } from '../../i18n'
import { formatDay } from '../../lib/format'
import { brusselsDay, cityBySlug, formatPrayerTime } from '../../lib/prayer'
import { countdown, imsakiya, ramadanRange, ramadanState } from '../../lib/ramadan'
import { fetchRunningOffers, type Offer } from '../../lib/offers'
import { isSupabaseConfigured } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { OfferCard } from '../../components/OfferCard'
import { PrayerChoices, usePrayerPrefs } from '../../components/PrayerChoices'
import { Empty } from '../../components/ListState'
import { PostCard } from '../../components/PostCard'
import { fetchPosts, type Post } from '../../lib/posts'
import { Link } from 'react-router-dom'
import { localePath } from '../../i18n/langs'

/** «رمضان»: countdown, imsakiya for the chosen city, iftar offers. Calculated in the browser. */
export function Component() {
  const t = useT()
  const lang = useLang()
  const now = useNow()
  const [prefs, change] = usePrayerPrefs()
  const [offers, setOffers] = useState<Offer[] | null>(null)
  const [events, setEvents] = useState<Post[] | null>(null)
  useEffect(() => {
    if (!isSupabaseConfigured) { setOffers([]); setEvents([]); return }
    fetchRunningOffers().then((o) => setOffers(o.filter((x) => x.is_ramadan))).catch(() => setOffers([]))
    fetchPosts('event').then((p) => setEvents(p.filter((x) => x.is_ramadan))).catch(() => setEvents([]))
  }, [])

  const city = prefs && cityBySlug(prefs.city)
  const state = city && prefs && now ? ramadanState(city, prefs.method, now) : null
  const range = useMemo(() => (now ? ramadanRange(brusselsDay(now)) : null), [now && brusselsDay(now)]) // eslint-disable-line react-hooks/exhaustive-deps
  const days = useMemo(() => (city && prefs && range ? imsakiya(city, prefs.method, range.start, range.end) : []), [city, prefs, range])
  const today = now ? brusselsDay(now) : ''

  return (
    <>
      <Head>
        <title>{`${t('ramadan.title')} | ${t('app.name')}`}</title>
        <meta name="description" content={t('ramadan.desc')} />
      </Head>
      <h1 className="page-title">🌙 {t('ramadan.title')}</h1>
      <p className="muted" style={{ marginTop: 0 }}>{t('ramadan.desc')}</p>

      {state && state.phase !== 'after' && now && (
        <section className="card ramadan-hero" aria-live="polite">
          {state.phase === 'before'
            ? <b>{t('ramadan.before', { n: state.daysLeft, date: formatDay(state.start, lang) })}</b>
            : <>
                <b>{t('ramadan.dayN', { n: state.dayN })}</b>
                <span>{t(state.next.what === 'iftar' ? 'ramadan.toIftar' : 'ramadan.toImsak', { ...countdown(now, state.next.at), time: formatPrayerTime(state.next.at) })}</span>
              </>}
        </section>
      )}

      <PrayerChoices prefs={prefs} change={change} />

      <section className="stack" style={{ marginTop: 8 }}>
        <h2 className="section-title">🍽️ {t('ramadan.offers')}</h2>
        {offers && offers.length === 0 && <Empty text={t('ramadan.noOffers')} />}
        {offers && offers.length > 0 && <ul className="offer-list">{offers.map((o) => <li key={o.id}><OfferCard o={o} /></li>)}</ul>}
      </section>

      <section className="stack" style={{ marginTop: 16 }}>
        <h2 className="section-title">🌙 {t('ramadan.events')}</h2>
        {events && events.length === 0 && <Empty text={t('ramadan.noEvents')} />}
        {events?.map((p) => <PostCard key={p.id} p={p} />)}
        <p className="muted" style={{ margin: 0 }}>{t('ramadan.addYours')} <Link to={localePath(lang, '/advertise')}>{t('posts.contactUs')}</Link></p>
      </section>

      {days.length > 0 && (
        <section style={{ marginTop: 16 }}>
          <h2 className="section-title">{t('ramadan.table')} {range ? range.year : ''}</h2>
          <div className="table-scroll">
            <table className="imsakiya">
              <thead><tr><th>{t('ramadan.day')}</th><th>{t('ramadan.date')}</th><th>{t('ramadan.imsak')}</th><th>{t('prayer.names.fajr')}</th><th>{t('ramadan.iftar')}</th><th>{t('prayer.names.isha')}</th></tr></thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.day} className={d.day === today ? 'imsakiya__today' : undefined}>
                    <td>{d.n}</td><td>{formatDay(d.day, lang)}</td>
                    <td dir="ltr">{formatPrayerTime(d.imsak)}</td><td dir="ltr">{formatPrayerTime(d.fajr)}</td>
                    <td dir="ltr"><b>{formatPrayerTime(d.maghrib)}</b></td><td dir="ltr">{formatPrayerTime(d.isha)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <p className="muted" style={{ fontSize: 13 }}>{t('ramadan.note')}</p>
    </>
  )
}

export default Component
