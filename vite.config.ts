import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { writeSitemap } from './scripts/sitemap'
import { writeSpaShell } from './scripts/spaShell'

// CAP_BUILD=1: build for the Android app (no service worker, no sitemap, output in dist-app/).
const appBuild = Boolean(process.env.CAP_BUILD)
// SITE_BASE=/dalilak/: the site lives in a sub-folder (GitHub Pages project site). Pages are then written as
// folder/index.html, which every static host serves for "/folder" (it redirects to "/folder/").
const siteBase = !appBuild && process.env.SITE_BASE ? `/${process.env.SITE_BASE.replace(/^\/+|\/+$/g, '')}/`.replace('//', '/') : '/'

// VITE_NESTED=1 (set by the GitHub Pages workflow): folder/index.html also when the site has its own domain, because the
// addresses shared until now end with "/", and GitHub Pages answers those with 404 for flat "page.html" files.
const nested = siteBase !== '/' || (!appBuild && process.env.VITE_NESTED === '1')

export default defineConfig(({ mode }) => ({
  base: siteBase,
  build: { outDir: appBuild ? 'dist-app' : 'dist' },
  plugins: [
    react(),
    !appBuild && VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['icons/favicon.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'دليلك شو هون',
        short_name: 'دليلك شو هون',
        description: 'مطاعم ومحلات وخدمات بمكان واحد: ملاحم حلال، أطباء، محامون، مساجد وأكثر.',
        lang: 'ar',
        dir: 'rtl',
        start_url: siteBase,
        scope: siteBase,
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#0b5d5b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache only the app shell (JS/CSS/fonts/icons). HTML pages are NOT precached: every page points to
        // hashed data files of its own deploy, so an old cached page breaks after the next deploy
        // ("Unexpected token '<' ... is not valid JSON"). Pages come from the network first instead.
        globPatterns: ['**/*.{js,css,svg,png}', 'assets/*{arabic,latin}-{400,500,700}-normal*.woff2'],
        globIgnores: ['**/*.html', '**/l/**', 'static-loader-data/**'],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: { cacheName: 'pages', networkTimeoutSeconds: 4, expiration: { maxEntries: 80 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/static-loader-data'),
            handler: 'NetworkFirst',
            options: { cacheName: 'page-data', networkTimeoutSeconds: 4, expiration: { maxEntries: 120 } },
          },
        ],
      },
    }),
  ],
  ssgOptions: {
    script: 'async',
    formatting: 'none',
    dirStyle: nested ? 'nested' : 'flat',
    concurrency: 8,
    onFinished: async (dir: string) => {
      await writeSpaShell(dir)
      if (!appBuild) await writeSitemap(dir, loadEnv(mode, process.cwd(), 'VITE_'), nested)
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
}) as never)
