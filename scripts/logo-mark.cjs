// The Dalilak mark (a signpost: one arrow each way) for the icon scripts. Same drawing as src/components/Logo.tsx.
const TEAL = '#0b5d5b'
const SAFFRON = '#f0a733'
const SHAPES = `<rect x="46" y="8" width="8" height="84" rx="4" fill="#fff"/><path fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round" d="M24 18H72L86 29.5L72 41H24Z"/><path fill="${SAFFRON}" stroke="${SAFFRON}" stroke-width="4" stroke-linejoin="round" d="M76 48H28L14 59.5L28 71H76Z"/>`
/** The mark alone, on a transparent square; the post fills 84% of the height. */
const sign = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100">${SHAPES}</svg>`
module.exports = { TEAL, SAFFRON, SHAPES, sign }
