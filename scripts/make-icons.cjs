// Renders the website's pictures of the logo (favicon, PWA icons, header, opening screen) with the pre-installed
// Chromium. The .webp files need Pillow (python3 -m pip install pillow).
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { svg, logo, icon, iconSquare, city, draw } = require('./logo-art.cjs')
// [file, width, height, drawing]; maskable icons may be cut to a circle, so the drawing is smaller
const out = [
  ['public/icons/favicon.png', 96, 96, iconSquare(96)],
  ['public/icons/icon-192.png', 192, 192, iconSquare(192)],
  ['public/icons/icon-512.png', 512, 512, iconSquare(512)],
  ['public/icons/maskable-512.png', 512, 512, iconSquare(512, { safe: true })],
  ['public/icons/apple-touch-icon.png', 180, 180, iconSquare(180)],
  ['public/bruno/bruno-logo.webp', 184, 176, svg('115 175 950 909', 184, 176, icon())],
  ['public/bruno/bruno-sign.webp', 1000, 1250, svg('9 176 1160 1450', 1000, 1250, logo(900))],
  ['public/bruno/city.webp', 2000, 820, city()],
]
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  const tmp = path.join(os.tmpdir(), 'shuhon-art.png')
  for (const [file, w, h, body] of out) {
    await draw(page, body, w, h)
    const webp = file.endsWith('.webp')
    await page.screenshot({ path: webp ? tmp : file, omitBackground: webp })
    if (webp) execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], quality=88, method=6)', tmp, file])
    console.log(file)
  }
  fs.rmSync(tmp, { force: true })
  await browser.close()
})()
