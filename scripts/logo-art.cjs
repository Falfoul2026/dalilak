// The Shuhon logo (Yousef, 26 Dec 2026): Bruno holds a two-way sign, «شو» on the upper board and «هون» on the lower one.
// Used by make-icons.cjs and make-app-assets.cjs. Drawn from Bruno's own picture (assets/logo), the boards are vectors.
const fs = require('fs')
const path = require('path')
const TEAL = '#0b5d5b'
const SAFFRON = '#f0a733'
const CREAM = '#fff8ea'
const root = path.resolve(__dirname, '..')
const data = (file, type) => `data:${type};base64,${fs.readFileSync(path.join(root, file)).toString('base64')}`
const cairo = (f) => data(`node_modules/@fontsource/cairo/files/cairo-${f}-900-normal.woff2`, 'font/woff2')
const css = () => `@font-face{font-family:ShuhonAr;src:url(${cairo('arabic')})}@font-face{font-family:ShuhonLat;src:url(${cairo('latin')})}*{margin:0}svg{display:block}`

const DEFS = `<defs>
<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#f6e8cc"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc25a"/><stop offset="1" stop-color="#ec9a22"/></linearGradient>
<linearGradient id="p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3da"/><stop offset="1" stop-color="#d9c094"/></linearGradient>
<filter id="s" x="-20%" y="-30%" width="140%" height="170%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#1b0d06" flood-opacity=".45"/></filter>
<filter id="s2" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="7" stdDeviation="6" flood-color="#1b0d06" flood-opacity=".5"/></filter></defs>`

// All drawings use the coordinates of Bruno's picture: 1080 x 1440, his middle at x = CX.
const CX = 589
const word = (text, x, y, maxW, maxH, color = TEAL) =>
  `<text data-fit="${x},${y},${maxW},${maxH}" font-family="ShuhonAr" font-size="200" fill="${color}">${text}</text>`

/** Two boards: y = top edge, h = board height, w = half width, tip = arrow length, post = length of the post. */
function boards({ y, h, w, tip, gap, post = 0, upperMax = 420 }) {
  const y2 = y + h + gap
  const upper = `M${CX - w} ${y}H${CX + w - 20}L${CX + w + tip - 20} ${y + h / 2}L${CX + w - 20} ${y + h}H${CX - w}Z`
  const lower = `M${CX + w} ${y2}H${CX - w + 20}L${CX - w - tip + 20} ${y2 + h / 2}L${CX - w + 20} ${y2 + h}H${CX + w}Z`
  const board = (d, fill) => `<path d="${d}" fill="url(#${fill})" stroke="${TEAL}" stroke-width="34" stroke-linejoin="round" filter="url(#s)"/>
    <path d="${d}" fill="url(#${fill})" stroke="url(#${fill})" stroke-width="16" stroke-linejoin="round"/>`
  const pole = post ? `<rect x="${CX - 34}" y="${y + 20}" width="68" height="${post}" rx="20" fill="url(#p)" stroke="${TEAL}" stroke-width="9"/>` : ''
  return `${pole}${board(upper, 'w')}${board(lower, 'g')}
    ${word('شو', CX + 6, y + h * 0.52, upperMax, h * 0.88)}${word('هون', CX - 25, y2 + h * 0.5, 700, h * 0.88)}`
}
/** His paws over the upper edge; dx = distance from his middle. */
function paws({ y, dx, scale }) {
  const w = 230 * scale
  const one = `<image href="${data('assets/logo/paw.webp', 'image/webp')}" x="${CX + dx - w / 2}" y="${y - 95 * scale}" width="${w}" height="${235 * scale}" style="filter:brightness(1.28) saturate(1.05)"/>`
  return `<g filter="url(#s2)">${one}<g transform="translate(${2 * CX} 0) scale(-1 1)">${one}</g></g>`
}
const bear = (clip) => `<clipPath id="cb"><path d="${clip}"/></clipPath><g clip-path="url(#cb)"><image href="${data('assets/logo/bear.webp', 'image/webp')}" width="1080" height="1440"/></g>`

/** The full logo, with the post under the boards. Spans x 30–1148, y 180–(820 + post). */
const logo = (post = 640) => DEFS + bear('M0 0H1200V1290H0Z') + boards({ y: 800, h: 250, w: 450, tip: 130, gap: 26, post }) + paws({ y: 800, dx: 335, scale: 1.08 })
/** For icons: his face larger, the sign right under his chin. Spans x 120–1060, y 180–1065. */
const icon = () => DEFS + bear('M0 0H1200V622H960V900H218V622H0Z') + boards({ y: 640, h: 196, w: 368, tip: 112, gap: 22, upperMax: 320 }) + paws({ y: 640, dx: 292, scale: 0.88 })

const svg = (viewBox, w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w}" height="${h}">${body}</svg>`
const backdrop = `<defs><radialGradient id="ib" cx=".5" cy=".36" r=".75"><stop offset="0" stop-color="#2f9a92"/><stop offset=".55" stop-color="#12706c"/><stop offset="1" stop-color="#074341"/></radialGradient></defs>`
/** Icon square. safe: smaller, so that a round mask cuts nothing. bg: 'teal' or none. only: 'bg' leaves Bruno out. */
function iconSquare(size, { safe = false, bg = true, art = true } = {}) {
  const side = safe ? 1180 : 1000
  const x = CX - side / 2
  const y = 622 - side / 2
  return svg(`${x} ${y} ${side} ${side}`, size, size, `${bg ? `${backdrop}<rect x="${x}" y="${y}" width="${side}" height="${side}" fill="url(#ib)"/>` : ''}${art ? icon() : ''}`)
}

// ---- the city at night behind him
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
function houses(W, base, minH, maxH, color, windows, minW, maxW, opacity = 1) {
  let s = ''
  for (let x = -20; x < W + 20;) {
    const w = minW + rnd() * (maxW - minW)
    const y = base - (minH + rnd() * (maxH - minH))
    const r = w * 0.45
    const roof = [
      `V${y}L${x + w / 2} ${y - r}L${x + w} ${y}`,
      `V${y}h${w * 0.2}v${-r * 0.35}h${w * 0.18}v${-r * 0.35}h${w * 0.24}v${r * 0.35}h${w * 0.18}v${r * 0.35}h${w * 0.2}`,
      `V${y}Q${x} ${y - r * 0.9} ${x + w / 2} ${y - r * 0.9}T${x + w} ${y}`,
      `V${y}L${x + w * 0.2} ${y - r * 0.6}H${x + w * 0.8}L${x + w} ${y}`,
    ][Math.floor(rnd() * 4)]
    s += `<path d="M${x} ${base}${roof}V${base}Z" fill="${color}"/>`
    if (windows) {
      const n = Math.max(2, Math.round(w / 46))
      const g = w / (n + 0.5)
      for (let yy = y + 18; yy < base - 30; yy += 62) for (let i = 0; i < n; i++) if (rnd() < 0.72)
        s += `<rect x="${x + g * 0.5 + i * g}" y="${yy}" width="${g * 0.48}" height="34" rx="${rnd() < 0.4 ? g * 0.24 : 4}" fill="${windows}" opacity="${(0.45 + rnd() * 0.55).toFixed(2)}"/>`
    }
    x += w - 1.5
  }
  return `<g opacity="${opacity}">${s}</g>`
}
/** Strip of houses for the opening screen, transparent above the roofs. */
function city() {
  seed = 7
  return svg('0 0 2000 820', 2000, 820, houses(2000, 820, 540, 700, '#14807a', null, 110, 190, 0.55) + houses(2000, 820, 380, 520, '#074341', '#ffcf70', 130, 215))
}
const pin = (x, y, s, color) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-14-20-24-30-24-46A24 24 0 1 1 24-46C24-30 14-20 0 0Z" fill="${color}"/><circle cy="-46" r="9" fill="${TEAL}"/></g>`
/** Google Play feature graphic. */
function banner() {
  seed = 11
  const k = 0.385
  const at = `translate(${300 - CX * k} -45) scale(${k})`
  const stars = Array.from({ length: 45 }, () => `<circle cx="${(rnd() * 1024).toFixed(0)}" cy="${(rnd() * 200).toFixed(0)}" r="${(1 + rnd() * 2.6).toFixed(1)}" fill="#fff3d2" opacity="${(0.3 + rnd() * 0.6).toFixed(2)}"/>`).join('')
  return svg('0 0 1024 500', 1024, 500, `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#063b3a"/><stop offset=".45" stop-color="#0f6f6a"/><stop offset="1" stop-color="#e9a94a"/></linearGradient>
    <radialGradient id="gl"><stop offset="0" stop-color="#fff0c4"/><stop offset=".45" stop-color="#ffc65c" stop-opacity=".78"/><stop offset="1" stop-color="#ffc760" stop-opacity="0"/></radialGradient></defs>
    <rect width="1024" height="500" fill="url(#sk)"/><circle cx="300" cy="190" r="380" fill="url(#gl)"/>${stars}
    ${houses(1024, 500, 120, 200, '#14807a', null, 50, 90, 0.55)}${houses(1024, 500, 42, 75, '#074341', '#ffcf70', 60, 100)}
    <g transform="${at}">${logo(900)}</g>
    ${word('شو هون', 765, 130, 320, 120, CREAM)}<text x="765" y="275" font-family="ShuhonLat" font-size="78" text-anchor="middle" fill="${SAFFRON}">Shuhon</text>
    ${word('دليلك العربي في بلجيكا وأوروبا', 765, 335, 440, 60, CREAM)}
    ${pin(945, 110, 0.55, SAFFRON)}${pin(560, 95, 0.42, CREAM)}`)
}

/** Puts the page's content in place: loads the fonts and centres the ink of each word in its box. */
async function draw(page, body, w, h) {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(`<style>${css()}</style>${body}`)
  await page.evaluate(async () => {
    await document.fonts.load('200px ShuhonAr', 'شو هون')
    await document.fonts.load('200px ShuhonLat', 'Shuhon')
    await Promise.all([...document.querySelectorAll('image, img')].map((i) => { const im = new Image(); im.src = i.getAttribute('href') || i.src; return im.decode() }))
    const c = document.createElement('canvas').getContext('2d')
    c.font = '200px ShuhonAr'
    c.direction = 'rtl'
    c.textAlign = 'left'
    for (const t of document.querySelectorAll('[data-fit]')) {
      const [x, y, mw, mh] = t.dataset.fit.split(',').map(Number)
      const m = c.measureText(t.textContent)
      const k = Math.min(mw / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft), mh / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
      t.setAttribute('font-size', 200 * k)
      t.setAttribute('x', x - ((m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2) * k)
      t.setAttribute('y', y + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k)
    }
  })
}
module.exports = { TEAL, svg, logo, icon, iconSquare, city, banner, draw }
