// Email to Yousef for one contact form message (add shop, report, advertise, sell, ad interest, job application, feedback).
import type { Mail } from '../../netlify/lib/reminders'

export interface ContactRow { id: number; kind: string; data: Record<string, string>; created_at: string }

const KIND: Record<string, string> = {
  'add-shop': 'أضف محلك / Add a shop',
  report: 'إبلاغ عن خطأ / Report',
  advertise: 'أعلن معنا / Advertise',
  sell: 'بيع وشراء / Sell',
  'ad-interest': 'مهتم بإعلان / Ad interest',
  'job-apply': 'طلب وظيفة / Job application',
  feedback: 'ملاحظة على التطبيق / Feedback',
}
const LABEL: Record<string, string> = {
  shopName: 'المحل / Shop', business: 'الشركة / Business', whatSell: 'شو بدو يبيع / Selling', ad: 'الإعلان / Ad', job: 'الوظيفة / Job',
  city: 'المدينة / City', price: 'السعر / Price', name: 'الاسم / Name', email: 'Email', phone: 'Phone',
  featured: 'مهتم بالمميّز / Featured', message: 'الرسالة / Message', shopUrl: 'Shop link', adUrl: 'Ad link', jobUrl: 'Job link',
  sellCategory: 'القسم / Section', sellerType: 'مين البائع / Seller', hasPhotos: 'عنده صور / Has photos', saleVideo: 'بدو فيديو مع برونو / Wants the video', adTerms: 'وافق على شروط الإعلان / Ad terms',
  d_kind: 'النوع / Kind', d_rent: 'الإيجار / Rent', d_area: 'المساحة / Area', d_lease: 'مدة العقد / Lease', d_equipment: 'المعدات / Equipment',
  d_reason: 'سبب البيع / Reason', d_bedrooms: 'غرف النوم / Bedrooms', d_epc: 'PEB / EPC', d_year: 'سنة الصنع / Year', d_km: 'Km',
  d_fuel: 'الوقود / Fuel', d_gearbox: 'الغيار / Gearbox', d_inspection: 'الفحص الفني / Inspection', d_deposit: 'التأمين / Deposit', d_available: 'متوفر من / Available',
  topic: 'الموضوع / Topic', from: 'من أي صفحة / From page', via: 'app / web',
  lang: 'Language', page: 'Page',
}
const ORDER = ['topic', 'shopName', 'business', 'sellCategory', 'whatSell', 'sellerType', 'ad', 'job', 'city', 'price', 'name', 'email', 'phone', 'featured', 'message', 'shopUrl', 'adUrl', 'jobUrl', 'lang', 'page']
const TOPIC: Record<string, string> = { problem: 'مشكلة / Problem', idea: 'فكرة / Idea', dislike: 'ما عجبه / Dislike', like: 'عجبه / Like' }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const isEmail = (s: string | undefined) => Boolean(s && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s))

export function renderContactMail(m: ContactRow, to: string, adminUrl: string): Mail {
  const keys = Object.keys(m.data).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99))
  const who = m.data.shopName || m.data.business || m.data.whatSell || m.data.ad || m.data.name || (m.kind === 'feedback' ? m.data.message : '') || ''
  const subject = `[دليلك شو هون] ${KIND[m.kind] ?? m.kind}${who ? ` – ${who}` : ''}`.slice(0, 180)
  const rows = keys.map((k) => [LABEL[k] ?? k, k === 'topic' ? TOPIC[m.data[k]] ?? m.data[k] : m.data[k]] as const)
  const text = [
    `${KIND[m.kind] ?? m.kind} (#${m.id}, ${m.created_at})`,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    adminUrl ? `Admin: ${adminUrl}` : '',
  ].join('\n').trim()
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
<h2 style="color:#0b5d5b;margin:0 0 8px">${esc(KIND[m.kind] ?? m.kind)}</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) =>
    `<tr><td style="color:#667;vertical-align:top;white-space:nowrap">${esc(k)}</td><td dir="auto" style="white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>
${adminUrl ? `<p><a href="${esc(adminUrl)}">لوحة الإدارة ← الرسائل / Admin → Messages</a></p>` : ''}
<p style="color:#889;font-size:12px">#${m.id} · ${esc(m.created_at)}</p></div>`
  // Reply goes straight to the visitor when they left an email.
  return { to, subject, text, html, ...(isEmail(m.data.email) ? { replyTo: m.data.email } : {}) }
}
