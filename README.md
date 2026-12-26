# دليلك شو هون · Shuhon (formerly دليلك / Dalilak)

The directory of restaurants, shops and services (Belgium first, more European countries next) – website, installable PWA and Android app from one codebase.

- **Web:** React 19 + Vite + TypeScript, pre-rendered with `vite-react-ssg` (every page is static HTML for Google), PWA via `vite-plugin-pwa`.
- **Languages:** Arabic (default, RTL, `/`), French `/fr`, Dutch `/nl`, English `/en` – i18next.
- **Backend:** Supabase (Postgres + RLS, Auth, Storage, Edge Functions, pg_cron).
- **Android:** Capacitor (step 7). Payments only on the website (Stripe, step 6).

## Commands

| | |
|---|---|
| `npm install` | install |
| `npm run dev` | local dev server |
| `npm run build` | static build into `dist/` |
| `npm test` | unit tests (translations, data mapping, URLs) |
| `npm run typecheck` | TypeScript |
| `npm run db:test` | applies all migrations + data on a throwaway local Postgres and runs the RLS tests |
| `npm run db:bundle` | regenerates `supabase/setup.sql` (all migrations + data, for the Supabase SQL editor) |
| `npm run import` | upserts `data/dalilak-data.json` into `DATABASE_URL` (idempotent); `-- --sql out.sql` writes SQL instead |

## Setup

1. `cp .env.example .env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. New Supabase project → SQL Editor → paste `supabase/setup.sql` → Run.
3. Sign up / add your user, then in the SQL editor: `select public.bootstrap_admin('you@example.com');`

Arabic step-by-step guide: [`docs/SUPABASE_SETUP_AR.md`](docs/SUPABASE_SETUP_AR.md).

## Database

Migrations in `supabase/migrations/` (in order): schema → RLS & grants → functions → storage → lookup data.
Rules that matter:

- Every table has RLS. Visitors read active listings only. Users write only their own rows.
- Owners never update `listings` directly: edits go to `listing_edits`, photos to `listing_photos`, both approved by the admin.
- Admin actions are `admin_*()` functions that check `is_admin()`.
- Free listing: name, category, address, phone, Google rating. Premium adds logo, up to 8 photos, description, offer line, website, verified badge, stats. When premium ends the listing stays; only the extras disappear.
- "الأعلى تقييماً" (`top_rated`) is rating only; "أماكن مميزة" (`featured_listings`) is premium only, shuffled for equal exposure; search boosts premium inside its category/province and the UI always labels it.

## Deploy (GitHub Pages, free): https://falfoul2026.github.io/dalilak/

- `.github/workflows/pages.yml` builds and deploys on every push to `main`, every night (fresh pre-rendered pages for
  new shops) and on demand (Actions → *Deploy website* → Run workflow).
- One-time settings: Settings → Pages → Source **GitHub Actions**; Settings → Secrets and variables → Actions →
  **Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable key, safe in the browser).
- The site is in the `/dalilak/` folder: the build gets `SITE_BASE=/dalilak/` and writes every page as
  `page/index.html` (the host turns `/dalilak/offers` into `/dalilak/offers/`; the app drops the slash again).
  Canonical links and the sitemap use the final addresses (with `/`). A custom domain later needs no code change
  (the workflow reads the address from the Pages settings).
- `docs/privacy.html` is copied to `/dalilak/privacy.html` (the privacy link of the Google Play listing).
- The Netlify site (`netlify.toml`, `netlify/functions`) is kept as it was but is no longer needed.
- The build reads all active listings from Supabase and pre-renders `/l/<slug>` in 4 languages, plus `sitemap.xml`.
  New or changed listings appear on the site immediately (loaded in the browser); their static page for Google
  comes with the next build (deploy hook – step 5).
- `dist/404.html` is an empty app shell: pages without a static file still work in the browser.

In this cloud container Node's `fetch` needs `NODE_USE_ENV_PROXY=1 npm run build` (proxy); Cloudflare does not.

## Admin panel (`/admin`)

Log in with the admin account (email + password created in Supabase → Authentication → Users, then
`select public.bootstrap_admin('email')`). From there: add/edit shops, upload logo (1) and photos (max 8, resized in
the browser), Featured on/off with optional end date, hide/show. Needs migration `20261126000006_admin_tools.sql`.
A new shop is live at once; its pre-rendered page for Google comes with the next deploy (every push and every night).

## Buy & Sell (`/market`)

Ads are managed in `/admin/ads` (needs migration `20261126000007_marketplace.sql`): title, section, city, price
(empty = on request), description, up to 8 photos (first = cover), status active/sold/hidden, and private fields
(commission, seller name/phone, notes) stored in `ads_private`, readable by the admin only.

## Banner ads (`/admin/banners`)

Needs migration `20261126000008_banners.sql`. A banner shows on the home page while it is visible, has an image, and
today (Brussels) is within its start/end dates; it disappears by itself after the end date. Private fields
(advertiser, price paid, notes) are in `banners_private`, admin-only.

## Offers & discounts (`/offers`, `/admin/offers`)

Needs migration `20261203000013_offers.sql`. The admin adds an offer for a shop (dropdown), with title, discount %,
optional conditions, start and end dates and an on/off switch. An offer is public only while it is on, its shop is
active and today (Brussels) is between its dates: it appears on its start day and disappears by itself after its end
day. The page sorts by ending soonest, filters by category and region like the main list, and each card opens the
shop's page (which also shows its running offers). Offers of Featured shops carry the small «إعلان» label.
No booking, QR or payments yet: later tables can reference `offers(id)`.
Sample offer for M et Mme Falfoul: `supabase/snippets/offer-falfoul-sample.sql`.

## Android app (Capacitor, `android/`)

- App id `be.dalilak.app` (Play package name; `com.dalilak.app` was taken; the Java namespace stays `com.dalilak.app`), name «دليلك شو هون». The web code is built with `CAP_BUILD=1` into `dist-app/` (no service worker,
  no sitemap) and copied into the app by `npx cap sync android`.
- Needs JDK 21 and the Android SDK (platform 36, build-tools). Set `ANDROID_HOME`.
- Release signing uses the **upload key**, kept outside the repo. Point `DALILAK_SIGNING` to its `keystore.properties`
  (storeFile, storePassword, keyAlias, keyPassword), then:
  - `npm run android:aab` → `android/app/build/outputs/bundle/release/app-release.aab` (Google Play)
  - `npm run android:apk` → `android/app/build/outputs/apk/release/app-release.apk` (install directly for testing)
- **Without a computer:** Actions → "Android app" → Run workflow on `main` (`.github/workflows/android.yml`) builds the test
  APK («دليلك شو هون تجربة», `be.dalilak.app.test`, installs beside the Play app) and the signed `.aab`. The upload key is one
  repository secret, `ANDROID_SIGNING`, made once with `tools/signing-secret.html` (offline page). PRs build only the test APK.
- Before every new Play upload raise `versionCode` (and `versionName`) in `android/app/build.gradle`.
- Icons/splash: `node scripts/make-app-assets.cjs && npx capacitor-assets generate --android ...` (sources in `assets/`);
  Play Store graphics in `store/`.
- Privacy policy URL for Play: https://falfoul2026.github.io/dalilak/privacy.html
- Put `VITE_SITE_URL=https://falfoul2026.github.io/dalilak` in `.env` before `npm run android:aab` (share links).

## Subscriptions, stats and renewal reminders

- Stats: `listing_events` (counts only: view once per tab session, phone taps, address/directions taps).
- Admin: each place has a **Subscription** box (owner email, email language, start/end dates, Renew +1 month,
  stats for the current period, "Send me a test reminder", logs). Dashboard tab **الاشتراكات**: ending within
  7 days, expired, reminder log. Migration `20261127000010_subscriptions.sql`.
- `.github/workflows/jobs.yml` → `scripts/jobs.ts` (GitHub Actions, replaces the Netlify functions):
  - daily 07:05 UTC: turns off Featured after the end date and emails each owner once per period when the end is
    7 days away (or closer, if a day was missed). Each reminder is reserved in `reminder_log` before sending, so it is
    never sent twice.
  - every 30 minutes: emails each new contact form message to Yousef (Reply-To = the visitor) and sends the test
    reminders queued by the admin button (marked [TEST], to REMINDER_REPLY_TO).
- Repository **secrets** (Settings → Secrets and variables → Actions, never in the repo): `SUPABASE_SERVICE_ROLE_KEY`,
  `GMAIL_APP_PASSWORD` (Gmail app password of daliladapp@gmail.com), `REMINDER_REPLY_TO` (Yousef's address).
  Without them the runs end with a warning and send nothing. GitHub pauses scheduled workflows after 60 days without
  commits (it emails first): re-enable in the Actions tab.

## Contact forms

Stored in Supabase (`contact_messages`, migration `20261204000014_github_pages.sql`): visitors can only send
(`submit_contact`, needs an email or a phone, flood guard); the admin reads them in `/admin/messages` and gets each one
by email from the scheduled job. Same in the Android app.
