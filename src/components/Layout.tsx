import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Head } from 'vite-react-ssg'
import { LangContext, useLang, useT } from '../i18n'
import { LANGS, dirOf, localePath, siteHref, splitLocale, type Lang } from '../i18n/langs'
import { BottomNav } from './BottomNav'
import { FeedbackBar } from './FeedbackBar'
import { InstallHint } from './InstallHint'
import { BrunoWelcome } from './Bruno'
import { AskBruno, BrunoFab } from './AskBruno'
import { brunoImg } from '../lib/bruno'
import { LangMenu } from './LangMenu'
import { CountryMenu } from './CountryMenu'
import { IconHeart, IconSearch } from './Icons'
import { HeaderSearchContext, headerSearchKind } from '../lib/headerSearch'
import { AuthProvider } from '../lib/auth'
import { FavoritesProvider, useFavorites } from '../lib/favorites'
import { initNative } from '../lib/native'

export function Layout({ lang }: { lang: Lang }) {
  return (
    <LangContext.Provider value={lang}>
      <AuthProvider>
        <FavoritesProvider>
          <Shell lang={lang} />
        </FavoritesProvider>
      </AuthProvider>
    </LangContext.Provider>
  )
}

function Shell({ lang }: { lang: Lang }) {
  const t = useT()
  useEffect(() => { void initNative() }, [])
  const { pathname } = useLocation()
  const rest = splitLocale(pathname).rest
  const kind = headerSearchKind(rest)
  const [q, setQ] = useState('')
  // A new page starts with an empty search box (the page itself may fill it from its URL afterwards).
  const lastRest = useRef(rest)
  useEffect(() => {
    if (lastRest.current !== rest) { lastRest.current = rest; setQ('') }
  }, [rest])
  const placeholder = kind === 'market' ? t('market.search') : kind === 'housing' ? t('housing.search') : kind === 'shops' ? t('shopSale.search') : kind === 'pros' ? t('pros.search') : t('home.searchPlaceholder')
  const siteUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '')
  return (
    <div className="app" dir={dirOf(lang)} lang={lang}>
      <Head>
        <html lang={lang} dir={dirOf(lang)} />
        <title>{`${t('app.name')} – ${t('app.tagline')}`}</title>
        <meta name="description" content={`${t('app.tagline')}. ${t('home.value')}`} />
        {siteUrl && LANGS.map((l) => (
          <link key={l} rel="alternate" hrefLang={l} href={siteHref(siteUrl, localePath(l, rest))} />
        ))}
        {siteUrl && <link rel="canonical" href={siteHref(siteUrl, localePath(lang, rest))} />}
        {siteUrl && <link rel="alternate" hrefLang="x-default" href={siteHref(siteUrl, localePath('ar', rest))} />}
      </Head>
      <header className="header">
        <div className="container header__row">
          <Link to={localePath(lang, '/')} className="brand">
            <img className="brand__logo" src={brunoImg('logo')} alt="" width={46} height={44} />
            <span className="brand__name">{t('app.name')}</span>
          </Link>
          <div className="header__menus">
            <SavedLink />
            <CountryMenu />
            {!kind && <LangMenu lang={lang} rest={rest} />}
          </div>
        </div>
        {/* The tagline always stands under the name (Yousef, 26 Dec 2026). */}
        <p className="container header__tagline">{t('app.tagline')}</p>
        {kind && (
          <div className="container header__tools">
            <form className="search search--header" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }}>
              <label className="visually-hidden" htmlFor="q">{placeholder}</label>
              <IconSearch />
              <input id="q" type="search" placeholder={placeholder} autoComplete="off" enterKeyHint="search"
                value={q} onChange={(e) => setQ(e.target.value)} />
            </form>
            <LangMenu lang={lang} rest={rest} />
          </div>
        )}
      </header>
      <main className="container">
        <HeaderSearchContext.Provider value={{ q, setQ }}>
          <Outlet />
        </HeaderSearchContext.Provider>
        <FeedbackBar />
      </main>
      <InstallHint />
      <BrunoWelcome />
      <BrunoFab />
      <AskBruno />
      <BottomNav />
    </div>
  )
}

/** Header shortcut to «محفوظاتي», with how many places are saved. */
function SavedLink() {
  const t = useT()
  const lang = useLang()
  const { order } = useFavorites()
  return (
    <Link to={localePath(lang, '/saved')} className="saved-link" aria-label={`${t('nav.saved')} (${order.length})`} title={t('nav.saved')}>
      <IconHeart size={20} />
      {order.length > 0 && <span className="saved-link__n" aria-hidden>{order.length > 99 ? '99+' : order.length}</span>}
    </Link>
  )
}
