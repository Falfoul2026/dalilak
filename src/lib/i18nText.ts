// Texts typed by the admin (banners, offers, ads, jobs, events, Bruno's words) in the visitor's language (migration 0029).
// The row keeps its original text; `i18n` holds the other languages, for example { fr: { title: '…' } }.
import type { Lang } from '../i18n/langs'
import { supabase } from './supabase'

export type I18nText = Partial<Record<Lang, Record<string, string>>>
export type I18nKind = 'banner' | 'offer' | 'ad' | 'post' | 'pick'

export const hasArabic = (s: string) => /[\u0620-\u064A]/.test(s)

/** `original` in the visitor's language. Without that translation: the original, but a visitor who does not read Arabic
 *  gets another translated language before an Arabic text. `key`: the field's name in `i18n`. */
export function trText(i18n: I18nText | null | undefined, key: string, original: string | null | undefined, lang: Lang): string {
  const own = i18n?.[lang]?.[key]?.trim()
  if (own) return own
  const text = original ?? ''
  if (lang === 'ar' || !hasArabic(text)) return text
  for (const l of ['en', 'fr', 'nl'] as const) {
    const other = i18n?.[l]?.[key]?.trim()
    if (other) return other
  }
  return text
}

/** The languages still missing: every one except the original's, for the fields that have an original text. */
export function missingLangs(i18n: I18nText | null | undefined, fields: Record<string, string | null | undefined>): Lang[] {
  const filled = Object.entries(fields).filter(([, v]) => v && hasArabic(v))
  return (['fr', 'nl', 'en'] as const).filter((l) => filled.some(([k]) => !i18n?.[l]?.[k]?.trim()))
}

/** Google Translate with the text filled in (opened by a tap only; free, no key). */
export const translateUrl = (text: string, to: Lang) =>
  `https://translate.google.com/?sl=auto&tl=${to}&op=translate&text=${encodeURIComponent(text.slice(0, 1500))}`

const missingColumn = (e: { code?: string } | null) => Boolean(e && (e.code === '42703' || e.code === 'PGRST204'))

/** Runs a select with the translations, or without them on a database where 0029 has not been run yet. */
export async function withI18n<R extends { error: { code?: string } | null }>(cols: string, run: (cols: string) => PromiseLike<R>): Promise<R> {
  const r = await run(`${cols},i18n`)
  return missingColumn(r.error) ? run(cols) : r
}

/** Admin: saves all translations of a row (after the row itself). `before`: what was stored, to skip a needless call. */
export async function adminSaveI18n(kind: I18nKind, id: number, i18n: I18nText, before?: I18nText | null): Promise<void> {
  const empty = (v?: I18nText | null) => !Object.values(v ?? {}).some((m) => Object.values(m ?? {}).some((s) => s.trim()))
  if (empty(i18n) && empty(before)) return
  const { error } = await supabase!.rpc('admin_save_i18n', { p_kind: kind, p_id: id, p: i18n })
  if (error) throw new Error(error.code === 'PGRST202' ? 'SQL 0029' : error.message)
}
