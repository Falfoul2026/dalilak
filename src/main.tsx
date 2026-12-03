import { ViteReactSSG } from 'vite-react-ssg'
import './i18n'
import './theme/base.css'
import { routes } from './routes'
import { initInstallPrompt } from './lib/install'

initInstallPrompt()

/** "/dalilak/" on GitHub Pages, "/" elsewhere (website on its own domain, Android app). */
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

// In a sub-folder every page is "page/index.html", so the host adds a trailing slash ("/dalilak/offers/").
// Drop it before the router starts, so routes, pre-rendered data and canonical links match.
if (typeof window !== 'undefined' && basename !== '/') {
  const p = window.location.pathname
  if (p.length > basename.length + 1 && p.endsWith('/')) {
    window.history.replaceState(window.history.state, '', p.replace(/\/+$/, '') + window.location.search + window.location.hash)
  }
}

export const createRoot = ViteReactSSG({ routes, basename })
