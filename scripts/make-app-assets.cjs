// Renders the Android icon/splash sources (assets/) and Play Store graphics (store/)
// with the pre-installed Chromium. Then: npx @capacitor/assets generate --android
const { chromium } = require('playwright')
const { TEAL, svg, logo, iconSquare, banner, draw } = require('./logo-art.cjs')
// The native splash is cropped to the screen: the logo stays in the middle third.
const splash = svg('0 0 2732 2732', 2732, 2732, `<rect width="2732" height="2732" fill="${TEAL}"/><g transform="translate(${1366 - 589 * 0.86} ${1366 - 820 * 0.86}) scale(.86)">${logo()}</g>`)
const jobs = [
  ['assets/icon-only.png', 1024, 1024, iconSquare(1024)], // full icon (legacy launchers)
  ['assets/icon-foreground.png', 1024, 1024, iconSquare(1024, { safe: true, bg: false }), true], // adaptive icon: nothing cut by a round mask
  ['assets/icon-background.png', 1024, 1024, iconSquare(1024, { art: false })],
  ['assets/splash.png', 2732, 2732, splash],
  ['assets/splash-dark.png', 2732, 2732, splash],
  // Play Store
  ['store/play-icon-512.png', 512, 512, iconSquare(512)],
  ['store/feature-graphic-1024x500.png', 1024, 500, banner()],
]
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ deviceScaleFactor: 1 })
  for (const [file, w, h, body, transparent] of jobs) {
    await draw(p, body, w, h)
    await p.screenshot({ path: file, omitBackground: !!transparent })
    console.log(file)
  }
  await b.close()
})()
