/** Belgian-friendly phone → international digits for wa.me / sms: ("0476 12 34 56" → "32476123456"). */
export function toIntlDigits(raw: string, countryCode = '32'): string {
  let d = raw.replace(/[^\d+]/g, '')
  if (d.startsWith('+')) return d.slice(1).replace(/\D/g, '')
  d = d.replace(/\D/g, '')
  if (d.startsWith('00')) return d.slice(2)
  if (d.startsWith('0')) return countryCode + d.slice(1)
  return d
}

export const waLink = (phone: string, text: string) => `https://wa.me/${toIntlDigits(phone)}?text=${encodeURIComponent(text)}`
export const smsLink = (phone: string, text: string) => `sms:+${toIntlDigits(phone)}?body=${encodeURIComponent(text)}`
