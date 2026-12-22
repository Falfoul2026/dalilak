// Renders the favicon and the PWA icons from the logo mark with the pre-installed Chromium.
const { chromium } = require('playwright')
const fs = require('fs')
const { TEAL, SHAPES, sign } = require('./logo-mark.cjs')
;(async () => {
// [file, size, mark size as a share of the icon]; maskable icons may be cut to a circle, so the mark is smaller
const out = [
  ['public/icons/icon-192.png', 192, 0.8],
  ['public/icons/icon-512.png', 512, 0.8],
  ['public/icons/maskable-512.png', 512, 0.66],
  ['public/icons/apple-touch-icon.png', 180, 0.78],
]
fs.writeFileSync('public/icons/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="${TEAL}"/><g transform="translate(50 50) scale(.86) translate(-50 -50)">${SHAPES}</g></svg>\n`)
const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
for (const [file, size, share] of out) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<html><body style="margin:0;height:${size}px;background:${TEAL};display:grid;place-items:center">${sign(size * share)}</body></html>`)
  await page.screenshot({ path: file, omitBackground: false })
  console.log(file)
}
await browser.close()
})()
