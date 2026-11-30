// The renewal reminder as a WhatsApp/SMS text, built in the admin panel (same wording as the email).
import { renderReminder, type EmailLang } from '../../netlify/lib/reminderEmail'
import { smsLink, waLink } from '../../netlify/lib/phone'
import { daysBetween, todayBrussels, type Billing, type PlaceStats } from './admin'

export function reminderText(name: string, slug: string, b: Billing, stats: PlaceStats): string {
  const today = todayBrussels()
  const site = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').replace(/\/$/, '')
  return renderReminder({
    lang: (['ar', 'fr', 'nl', 'en'].includes(b.email_lang) ? b.email_lang : 'ar') as EmailLang,
    name, endsOn: b.ends_on, daysLeft: Math.max(0, daysBetween(today, b.ends_on)),
    periodStart: b.period_start, today: today < b.ends_on ? today : b.ends_on, stats,
    priceEur: '20', pageUrl: site ? `${site}/l/${slug}` : null, channel: 'whatsapp',
  }).text
}

export { smsLink, waLink }
