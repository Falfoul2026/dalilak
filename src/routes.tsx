import type { RouteRecord } from 'vite-react-ssg'
import { Layout } from './components/Layout'
import { RouteError } from './components/RouteError'
import { LANGS, prefixOf } from './i18n/langs'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'
import { Claim, Login, Privacy, Report, Terms } from './pages/InfoPage'

// The same pages exist under "/", "/fr", "/nl" and "/en". Each tree is
// pre-rendered to static HTML at build time (good for Google).
// Pages with data are lazy so their loaders/getStaticPaths run at build time.
export const routes: RouteRecord[] = LANGS.map((lang) => ({
  path: prefixOf(lang) || '/',
  element: <Layout lang={lang} />,
  errorElement: <RouteError />,
  children: [
    { index: true, lazy: () => import('./pages/Home') },
    { path: 'l/:slug', lazy: () => import('./pages/Listing') },
    { path: 'top', lazy: () => import('./pages/TopRated') },
    { path: 'picks', lazy: () => import('./pages/OurPicks') },
    { path: 'saved', lazy: () => import('./pages/Saved') },
    { path: 'settings', Component: Settings },
    { path: 'add', lazy: () => import('./pages/Contact') },
    { path: 'contact', lazy: () => import('./pages/ContactUs') },
    { path: 'feedback', lazy: () => import('./pages/Feedback') },
    { path: 'advertise', lazy: () => import('./pages/Advertise') },
    { path: 'market', lazy: () => import('./pages/market/Market') },
    { path: 'housing', lazy: () => import('./pages/market/Market').then((m) => ({ Component: m.Housing, loader: m.loader })) },
    { path: 'pros', lazy: () => import('./pages/pros/Pros') },
    { path: 'owner', lazy: () => import('./pages/owner/Owner') },
    { path: 'shops-for-sale', lazy: () => import('./pages/market/Market').then((m) => ({ Component: m.ShopsForSale, loader: m.loader })) },
    { path: 'shops-for-sale/sell', lazy: () => import('./pages/market/Sell').then((m) => ({ Component: m.SellShop })) },
    { path: 'market/sell', lazy: () => import('./pages/market/Sell') },
    { path: 'market/:slug', lazy: () => import('./pages/market/AdPage') },
    { path: 'offers', lazy: () => import('./pages/offers/Offers') },
    { path: 'ramadan', lazy: () => import('./pages/ramadan/Ramadan') },
    { path: 'guide', lazy: () => import('./pages/guide/Guide').then((m) => ({ Component: m.GuideList })) },
    { path: 'guide/:slug', lazy: () => import('./pages/guide/Guide') },
    { path: 'review', lazy: () => import('./pages/Review') },
    { path: 'newcomer', lazy: () => import('./pages/Newcomer') },
    { path: 'admin/reviews', lazy: () => import('./pages/admin/AdminReviews') },
    { path: 'numbers', lazy: () => import('./pages/Numbers') },
    { path: 'jobs', lazy: () => import('./pages/posts/Posts').then((m) => ({ Component: m.Jobs })) },
    { path: 'events', lazy: () => import('./pages/posts/Posts').then((m) => ({ Component: m.Events })) },
    { path: 'admin/posts', lazy: () => import('./pages/admin/AdminPosts') },
    { path: 'admin/posts/new', lazy: () => import('./pages/admin/AdminPostEdit') },
    { path: 'admin/posts/:id', lazy: () => import('./pages/admin/AdminPostEdit') },
    { path: 'admin/poster/:id', lazy: () => import('./pages/admin/AdminPoster') },
    { path: 'admin', lazy: () => import('./pages/admin/AdminList') },
    { path: 'admin/new', lazy: () => import('./pages/admin/AdminEdit') },
    { path: 'admin/l/:id', lazy: () => import('./pages/admin/AdminEdit') },
    { path: 'admin/bruno', lazy: () => import('./pages/admin/AdminBruno') },
    { path: 'admin/fees', lazy: () => import('./pages/admin/AdminFees') },
    { path: 'admin/countries', lazy: () => import('./pages/admin/AdminCountries') },
    { path: 'admin/subs', lazy: () => import('./pages/admin/AdminSubs') },
    { path: 'admin/banners', lazy: () => import('./pages/admin/AdminBanners') },
    { path: 'admin/banners/new', lazy: () => import('./pages/admin/AdminBannerEdit') },
    { path: 'admin/banners/:id', lazy: () => import('./pages/admin/AdminBannerEdit') },
    { path: 'admin/ads', lazy: () => import('./pages/admin/AdminAds') },
    { path: 'admin/ads/new', lazy: () => import('./pages/admin/AdminAdEdit') },
    { path: 'admin/ads/:id', lazy: () => import('./pages/admin/AdminAdEdit') },
    { path: 'admin/messages', lazy: () => import('./pages/admin/AdminMessages') },
    { path: 'admin/offers', lazy: () => import('./pages/admin/AdminOffers') },
    { path: 'admin/offers/new', lazy: () => import('./pages/admin/AdminOfferEdit') },
    { path: 'admin/offers/:id', lazy: () => import('./pages/admin/AdminOfferEdit') },
    { path: 'login', Component: Login },
    { path: 'report', Component: Report },
    { path: 'claim', Component: Claim },
    { path: 'privacy', Component: Privacy },
    { path: 'terms', Component: Terms },
    { path: '*', Component: NotFound },
  ],
}))
