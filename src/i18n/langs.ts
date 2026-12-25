export const LANGS = ['ar', 'fr', 'nl', 'en', 'de', 'es', 'it'] as const
export type Lang = (typeof LANGS)[number]
export const DEFAULT_LANG: Lang = 'ar'

export const LANG_NAMES: Record<Lang, string> = { ar: 'العربية', fr: 'Français', nl: 'Nederlands', en: 'English', de: 'Deutsch', es: 'Español', it: 'Italiano' }

export const LANG_SHORT: Record<Lang, string> = { ar: 'ع', fr: 'FR', nl: 'NL', en: 'EN', de: 'DE', es: 'ES', it: 'IT' }

/** Long guides are written in four languages; German, Spanish and Italian readers get the English text. */
export type GuideLang = 'ar' | 'fr' | 'nl' | 'en'
export const guideLang = (lang: Lang): GuideLang => (lang === 'de' || lang === 'es' || lang === 'it' ? 'en' : lang)

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v)
export const dirOf = (lang: Lang) => (lang === 'ar' ? 'rtl' : 'ltr')

/** URL prefix: Arabic is the default and has none ("/"), others use "/fr", "/nl", "/en", "/de", "/es", "/it". */
export const prefixOf = (lang: Lang) => (lang === DEFAULT_LANG ? '' : `/${lang}`)

/** Build a path in a language: path('fr', '/top') -> '/fr/top'. */
export function localePath(lang: Lang, path = '/'): string {
  const p = path.startsWith('/') ? path : `/${path}`
  const full = `${prefixOf(lang)}${p}`
  return full.length > 1 && full.endsWith('/') ? full.slice(0, -1) : full || '/'
}

/** Site folder ("/dalilak/" on GitHub Pages, "/" elsewhere). */
const BASE = ((import.meta.env?.BASE_URL as string | undefined) ?? '/').replace(/\/$/, '')

/** "/dalilak/fr/top" -> "/fr/top" (for code that reads window.location instead of the router). */
export function stripBase(pathname: string, base = BASE): string {
  if (!base || base === '/') return pathname || '/'
  if (pathname === base) return '/'
  return pathname.startsWith(`${base}/`) ? pathname.slice(base.length) || '/' : pathname
}

/** Public address of a page: VITE_SITE_URL (with the folder) + path. In a folder every page is "page/index.html",
 *  so the real address ends with "/" (canonical links and the sitemap must not point to a redirect). */
export function siteHref(site: string, path: string, folder = BASE !== ''): string {
  return `${site}${path}${folder && path !== '/' && !path.endsWith('/') ? '/' : ''}`
}

/** Split "/fr/top" into { lang: 'fr', rest: '/top' }. */
export function splitLocale(pathname: string): { lang: Lang; rest: string } {
  const m = pathname.match(/^\/([a-z]{2})(?=\/|$)(.*)$/)
  if (m && isLang(m[1]) && m[1] !== DEFAULT_LANG) return { lang: m[1], rest: m[2] || '/' }
  return { lang: DEFAULT_LANG, rest: pathname || '/' }
}
