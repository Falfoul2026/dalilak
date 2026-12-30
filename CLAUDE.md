# «شو هون» / Shuhon (until 26 Dec 2026: «دليلك» / Dalilak) – notes for Claude

- Owner: Yousef. Reply to him in short Arabic; code, comments and commits in English.
- Spec: `docs/PLAN.md` (+ the original CLAUDE_CODE_SPEC). Follow the order of work there.
- Never commit keys. Never spend money or open paid services without asking Yousef.
- Supabase grants ALL on new public tables to anon/authenticated by default: every new migration must
  enable RLS, revoke, and grant only what is needed (see `20261126000002_rls.sql`), and add tests to
  `supabase/tests/`. Run `npm run db:bundle && npm run db:test` after changing SQL.
- New functions in `public` are executable by PUBLIC by default: revoke and grant explicitly.
- Language comes from the URL (`/`, `/fr`, `/nl`, `/en`) via `LangContext`; use `useT()`, not global i18n state,
  so pre-rendering never mixes languages. Every new string goes in all four locale files (a test checks).
- The Android app must never show a purchase button or payment link (`isNativeApp()`).
- Paid placement always says «إعلان» (`labels.featured` = «إعلان · مميّز», EU law; decision by Yousef 22 Dec 2026).
- Free listing shows: name, category, address, phone, Google rating, directions, short description (auto or first 160 characters),
  opening hours if known, languages, last update. Premium only: website link, logo, gallery (max 8), full description, offer line,
  verified badge, stats.
- Current business model (decision by Yousef): no shop-owner accounts/passwords, no Stripe, no domain/emails for now.
  Shops pay Yousef directly; he adds/edits shops, uploads logo/photos and toggles Featured in /admin.
  Visitor accounts are behind `flags.userAccounts` (VITE_USER_ACCOUNTS, off).
- Buy & Sell (`/market`, migration 0007): ads are created only by the admin (`/admin/ads`). Buyers contact Yousef on
  WhatsApp (never the seller). Seller details and commission live in `ads_private` (admin-only RLS) – never select
  them in public code. No payments in the app.
- Banner ads (migration 0008): `banners` are public only while visible, with an image, and today (Brussels) is
  between `starts_on` and `ends_on` (RLS does this). Advertiser/price/notes live in `banners_private` (admin-only).
  Every banner is labelled "إعلان" and links use rel="sponsored". Home has 8 ad places (5 at the top + 3 in the list,
  `TOP_AD_SLOTS`/`LIST_AD_SLOTS` in src/lib/banners.ts); newest banner = place 1, older ones move down (`sortBanners`:
  sort_order desc, id desc; a new banner gets the highest sort_order; /admin/banners shows place numbers and ▲▼).
  The banner title is written on the ad; a banner can link to a Dalilak shop (`shopLink`, opened by the router). Bruno's card is always first on Home, above the ads (decisions by Yousef 21 Dec 2026).
- Android: never commit the upload key or its passwords (kept outside the repo, `DALILAK_SIGNING`). Raise
  `versionCode` for every Play upload. The app build (`CAP_BUILD=1`) must not register a service worker.
  Yousef builds from his tablet with `.github/workflows/android.yml` (run by hand on `main`): test APK + signed `.aab`. The key is
  only in the secret `ANDROID_SIGNING`; the repo and its build artifacts are public, so never print or upload it.
- Hosting (decision by Yousef, Dec 2026, Netlify out of credits): GitHub Pages at https://shuhon.com (since 28 Dec 2026; before: https://falfoul2026.github.io/dalilak/)
  (`.github/workflows/pages.yml`, folder `/dalilak/` via `SITE_BASE`, nested `page/index.html`). Never hard-code "/" paths:
  use router links, `import.meta.env.BASE_URL`, `stripBase`/`siteHref` (src/i18n/langs.ts). Netlify files are kept untouched.
  Own domain (Yousef bought shuhon.com, .be, .eu at Combell, 26 Dec 2026): shuhon.com is the main address, the others forward. The Pages
  workflow follows Settings → Pages by itself (base path empty on an own domain, `VITE_NESTED=1` keeps folder pages, so old addresses that
  end with "/" still work). GitHub redirects the old github.io address. Shop links in banners are recognised on both addresses (`OWN_SITES`).
- Scheduled jobs run on GitHub Actions (`.github/workflows/jobs.yml` → `scripts/jobs.ts`): reminders, form emails, test
  reminders. Secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GMAIL_APP_PASSWORD`, `REMINDER_REPLY_TO`) only as repository secrets.
- Contact forms (migration 0014) are stored in Supabase (`submit_contact`, admin reads `/admin/messages`), no Netlify Forms.
- The live Supabase gives service_role no table grants (only RLS bypass); the test stub mirrors this. Security-invoker
  functions used by the jobs need explicit grants to service_role (migration 0015).
- Subscriptions (migration 0010): billing/logs are admin-only; reminders go through `claim_reminder` (never twice). Statistics must never block or break a page (`track()` swallows errors).
- Owners may have only a phone (migration 0011): no paid SMS. Phone-only reminders are listed for Yousef (daily digest
  email + admin) with wa.me/sms: links; he marks them sent (`admin_mark_whatsapp_reminder`, once per period).
- Offers (migration 0013, `/offers`, `/admin/offers`): admin-only writes (`admin_save_offer`, `admin_delete_offer`);
  RLS shows an offer only while active, its shop active and today (Brussels) within its dates. Loaded in the browser
  only (never pre-rendered). Offers of Featured shops carry «إعلان». No payments in the app.
- M et Mme Falfoul (id 1) is always the first featured place (migration 0012, `listings.pinned` generated from id):
  first in «أماكن مميزة» (the paid places, formerly «خياراتنا المفضلة») and among featured search results. Never in "الأعلى تقييماً" (ratings only).
- No «near me» / location feature (removed by Yousef, 20 Dec 2026): the Android app asks for no location permission.
- No prayer-times page or prayer notifications (decision by Yousef, 20 Dec 2026). `src/lib/prayer.ts` (adhan, on device)
  only feeds the Ramadan page (`/ramadan`: imsakiya, iftar countdown, Ramadan offers of any shop = `offers.is_ramadan`
  (0017), Ramadan iftars/invitations «عزومات» = events with `posts.is_ramadan` (0018)).
- Jobs and events (migration 0018, `posts`, `/jobs`, `/events`, `/admin/posts`): admin-only writes; job seekers apply
  through the 'job-apply' contact form to Yousef (never the employer). Loaded in the browser only.
- Name (decision by Yousef 26 Dec 2026): «شو هون» in Arabic, "Shuhon" in Latin letters; it replaces «دليلك» / Dalilak. In Arabic sentences write it
  between «». `tests/name.test.ts` fails if a locale file still has the old name. The old name stays only in technical names: Play package id
  `be.dalilak.app` (a new id = a new app and a new closed test), web folder `/dalilak/`, `localStorage` keys `dalilak.*` (renaming them loses people's
  saved places), repository, secrets, data file. Visit codes are shown as `SHUHON-…`; `serverVisitCode()` turns them into the `DALILAK-…` the SQL reads
  (0023, 0025) and old codes keep working. Notes below that say Dalilak mean this app.
  Tagline, always under the name (Yousef 26 Dec 2026, replaces his «no country, no عربي» of 22 Dec for the tagline only): «دليلك العربي في بلجيكا وأوروبا»,
  `app.tagline` in 4 languages; it is how people searching «دليلك» find the app. Never a country in the name or store title. The app is for everyone, Belgians and other Europeans too: no «عربية»/«الجالية» ("Arab", "community") in other general texts, only
  for facts (languages spoken, Arab embassies). The Arab character stays: «وصلت جديد؟» and the paperwork guide are offered in the
  Arabic interface only (`hasSettlingPages`). Apart from the tagline, Belgium is only
  named in content that is really about Belgium (paperwork guide, numbers, newcomer steps, Ramadan timetable, operator).
- Countries (0019, 0027): BE, FR, DE, NL, ES, IT. Only BE is open; the admin opens a country in /admin/countries
  (`countries.is_active`, read in the browser by `src/lib/country.ts`, no app update needed). Regions: `REGIONS` in
  `src/data/provinces.ts` = table `provinces`; slugs abroad start with the country code; cities in `src/data/citiesAbroad.ts`.
  The visitor's country (`useCountry`, localStorage `dalilak.country`) filters shops, offers, ads, jobs and events (`inCountry`).
  Pages written for Belgium only are hidden elsewhere (`hasBelgianPages`). Phones of shops abroad are saved as «+33…» (`intlPhone`).
- Housing (0020): `ad_category` room/flat on the same admin-only market board, `/housing`. Professionals: `/pros`.
- Owner tools (0021, decision by Yousef 20 Dec 2026): ONLY subscribed shops (premium_active) get a dashboard (`/owner`)
  through a private link Yousef makes in /admin (`admin_owner_link`; key in URL fragment `#k=`, only its sha256 stored in
  `owner_access`). Owners edit phone/website/hours/description/offer line, open/close (`temp_closed`), booking mode,
  manage bookings and offers, and redeem QR coupons (`owner_redeem_coupon`, once per code). Bookings (`submit_booking`)
  only for premium shops with booking on; the customer sends them to the shop on WhatsApp. Bookings are never public.
- Listing fees (0022, decision by Yousef 20 Dec 2026): NO commission on sales. One-time fee per Buy & Sell/housing ad by
  asking price (under 500 € free; 500–999 € = 10 €; 1,000–99,999 € = 35 €; 100,000 €+ = 100 €) + optional "Featured" boost (15 €/14 days,
  `ads.featured_until`, labelled «مميّز»). Amounts live in `market_settings` (admin-editable, /admin/fees). The sell form
  needs a price and a ticked terms box; `submit_contact` stores the terms version, time and fee server-side as proof.
  Payment is manual (bank transfer/Payconiq); an ad with an unpaid fee cannot be active (`fee_unpaid`).
- «محلات للتسليم» (`/shops-for-sale`, decision by Yousef 22 Dec 2026): the `business` ads of Buy & Sell on their own page (they stay in Buy & Sell
  too; no new table). On Home only while there is one (`useSections`). Package = ad fee + Featured + Bruno video at the normal prices
  (`shopPackageFee`). Dalilak only publishes and passes the buyer's message on: never write that it negotiates or takes a share
  (in Belgium brokering a "fonds de commerce" for others is an estate agent's job).
- Booking fee (0023, decision by Yousef): each booking gets a check-in code/QR (`DALILAK-B-<code>`); the shop scans or
  types it in /owner (`owner_checkin`). Shops pay a per-person fee (default 1 €) for bookings checked in or marked done;
  they must accept the booking terms before turning bookings on. Yousef invoices monthly (`admin_booking_invoice`,
  /admin/fees). No payment in the app.
- Advertising and subscription prices on /advertise (decision by Yousef 20 Dec 2026): Bruno video + story on the Bruno in
  Brussels pages 150 €; in-app ad 1/2/4 weeks = 20/35/60 €; full package (video + story + 4 weeks) 190 €; shop subscription
  30 €/month or 75 € for 3 months. All in `market_settings` (/admin/fees). Contact form only; no payment in the app.
- Bruno (migration 0024, decision by Yousef 20 Dec 2026): Yousef's bear is the face of the app. Pictures in `public/bruno/`
  (`brunoImg()`), opening screen each time the app opens: Bruno holding the sign above the city at night, with «hello» bubbles in 7 languages (a tap on one opens the app in that language and `saveLang` remembers it for the next opening; de/es/it open English until the app has them), closes by itself (`BrunoWelcome`, Yousef 23 Dec 2026; on the website once per visit and only on Home), Bruno in `Loading`/`Empty`.
  Home: «برونو بيرشّح» (`bruno_picks`, a shop or one of its offers, public only within its dates; a paid pick shows
  «مميّز» + «إعلان») and the «برونو» card (`bruno_settings`: channel links, latest video; https only, empty = hidden; no live cam in the app, decision by Yousef 21 Dec 2026, `live_url` column unused).
  Both are edited in /admin/bruno and loaded in the browser only. A paid pick costs `market_settings.bruno_pick_fee` (40 €/week).
- «اسأل برونو» (decision by Yousef 20 Dec 2026): floating Bruno (`BrunoFab`) and Bruno's picture open a chat (`AskBruno`).
  No paid AI: `understand()` in `src/lib/askBruno.ts` reads the question with the word lists of `src/data/askBrunoWords.ts` (notation explained
  there), `pickPlaces()` chooses the places. A category holds several kinds (mosques AND associations, lawyers AND accountants): Bruno answers with
  the exact kind only and says so when he has to widen the place or cannot find a word (Yousef, 24 Dec 2026). Never answer him with the
  fuzzy text search of the database («محاسب» looks like «محامي» to it). New words go in the lists, with a question in
  `tests/askBruno.test.ts` (it runs on the real imported places). A real AI version would cost money.
  The search box on Home uses the same words (`src/lib/placeSearch.ts`) and falls back to the database text search for names. No SQL needed.
- Verified reviews (0025, decision by Yousef 20 Dec 2026): `verified_reviews`, no accounts. A customer reviews at `/review`
  with the code of a real visit (checked-in/done booking `DALILAK-B-…`, or redeemed coupon `DALILAK-<offer>-<code>`), once per
  visit, within 60 days (`submit_verified_review`). Every review waits for Yousef's approval in /admin/reviews; only
  approved ones are public (`proof_ref` stays private). Shown on the shop page (`VerifiedReviews`). Not used in rankings.
- «وصلت جديد؟» (`/newcomer`, data in `src/data/newcomer.ts`): 10 first steps in Belgium in 4 languages, each linked to the
  app's guides/categories/pages; ticks are kept on the phone only (localStorage `dalilak.newcomer`). General info only.
- «محفوظاتي» (decision by Yousef 22 Dec 2026): visitors save places with ❤️ (beside every `ListingCard` and on the shop page);
  `/saved` lists them newest first; the header heart shows the count. Without visitor accounts they are kept on the phone
  only (localStorage `dalilak.saved`, `src/lib/favorites.tsx`), no login, nothing sent to the server. Distinct from
  «أماكن مميزة» (`/picks`, paid places). The heart is only for saved places.
- Pre-launch checklist (migration 0026, Yousef 22 Dec 2026):
  - Every Google rating says «تقييم Google» + number of reviews (`RatingLine`, `reviewsText`). `/top` explains its formula (`pages.top.how`).
  - «بيحكي عربي – تم التحقق» only with `listings.arabic_verified_on` (button in /admin, dated). `language_verified` came from the
    import and proves nothing: never use it for a claim.
  - Ad places on Home: all 5 top places are always shown: a real ad, else «إعلانك هون» (Yousef, 22 Dec 2026; do not reduce them again).
  - Housing, jobs, events: not promoted while empty (`useSections`), their pages say «قريباً».
  - `BrunoFab` is 64 px and fully visible at rest (Yousef, 22 Dec 2026: the docked one was not noticed); he slips aside while scrolling
    and settles where he covers the fewest buttons; hidden on forms and while typing.
  - Home keeps small buttons to Bruno's channels in his card at the top (`BrunoSection`).
  - One city filter everywhere (`ProvinceSelect`, a big button with a pin; on Home above the categories: tester feedback 25 Dec 2026), one spelling per city (`src/data/cities.ts`: show cities with `cityLabel`).
  - Valuable ads (business, property, car, rental, or 1,000 €+) need a photo and a known seller to go live (`assert_ad_ready` in SQL,
    `src/lib/adDetails.ts` for the fields). The ad page shows a scam warning before the contact form.
  - Operator identity and `PRICES_INCLUDE_TAX`: `src/data/operator.ts` (used in privacy, terms, `/contact`). Terms of ads: `AdTerms`.
  - `docs/privacy.html` is a static copy of the privacy text: update it with the locale files.
- Feedback «ملاحظاتك» (migration 0028, Yousef 22 Dec 2026, needed for Google Play's closed test): `/feedback`, only the message is
  required (no name, email or phone). Linked at the end of every page (`FeedbackBar`), on Home (`QuickLinks`), in Settings, `/contact` and
  «اسأل برونو». Stored as contact kind `feedback`; read in /admin/messages (own filter) and emailed by the job. Keep handled ones: they are
  the record of tester feedback for Google.
- Logo (decision by Yousef 26 Dec 2026, replaces the bare signpost): Bruno holds a signpost with one arrow each way, «شو» on the upper board and
  «هون» on the lower one; beside it in the header the name («شو هون» in Arabic, "Shuhon" in the other languages) with the tagline under it. Drawing: `scripts/logo-art.cjs` (sources in
  `assets/logo/`), rendered by `make-icons.cjs` (website) and `make-app-assets.cjs` (Android, Play). Never let an image model write the Arabic words.
- Translations of admin texts (migration 0029, tester feedback 23 Dec 2026): banners, offers, ads, posts and Bruno's picks keep one original
  text + `i18n` jsonb with the other languages. Always show them with `trText()` (`src/lib/i18nText.ts`), never the raw field. The admin
  fills them in `TranslationsBox` (Google Translate link, free; no paid translation service). A trigger drops translations when the original
  changes. An Arabic text without translation gets a «Translate» link (`TranslateLink`).
- Hijama and Arabic lessons (tester feedback 24 Dec 2026): places with `type_label` «حجامة» (category doc) and «تعليم العربي» (edu), added by
  `supabase/snippets/add-hijama-arabic-schools.sql`; use exactly these labels in /admin, search and «اسأل برونو» go by them. Hijama: only places
  whose own page names a nurse, doctor or physiotherapist.
- More details without calling (tester feedback 28 Dec 2026): `supabase/snippets/shop-details-from-websites.sql` fills EMPTY hours, descriptions (max 160
  characters) and phones from the shops' own websites, only when the address matches. Never copy hours from Google Maps. Shop pages without a subscription end with
  «أماكن مشابهة قريبة» (`similarPlaces`, by rating only, never payment; not on subscribers' pages) and Belgian mobiles get «اسأل على واتساب».
