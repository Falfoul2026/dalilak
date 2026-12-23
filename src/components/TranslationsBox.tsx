import { useT } from '../i18n'
import { LANGS, LANG_NAMES, type Lang } from '../i18n/langs'
import { hasArabic, missingLangs, translateUrl, type I18nText } from '../lib/i18nText'

export interface TrField { key: string; label: string; text: string; max: number; rows?: number }

/** Admin forms: the same texts in the other languages. «Google» opens the translation of the original in a new tab, ready to copy. */
export function TranslationsBox({ fields, value, onChange }: { fields: TrField[]; value: I18nText; onChange: (v: I18nText) => void }) {
  const t = useT()
  const filled = fields.filter((f) => f.text.trim())
  if (filled.length === 0) return null
  // The original is Arabic most of the time; a text typed in another language can get an Arabic version too.
  const langs = LANGS.filter((l) => l !== 'ar' || !filled.some((f) => hasArabic(f.text)))
  const set = (l: Lang, key: string, v: string) => onChange({ ...value, [l]: { ...value[l], [key]: v } })
  return (
    <fieldset className="tr-box">
      <legend>🌐 {t('admin.trTitle')}</legend>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t('admin.trHint')}</p>
      {langs.map((l) => (
        <details key={l} className="tr-box__lang">
          <summary>{filled.every((f) => value[l]?.[f.key]?.trim()) ? '✅' : '○'} {LANG_NAMES[l]}</summary>
          <div className="stack">
          {filled.map((f) => {
            const props = { lang: l, dir: l === 'ar' ? 'rtl' : 'ltr', maxLength: f.max, value: value[l]?.[f.key] ?? '' } as const
            return (
              <div key={f.key}>
                <label>{f.label}
                  {f.rows
                    ? <textarea rows={f.rows} {...props} onChange={(e) => set(l, f.key, e.target.value)} />
                    : <input {...props} onChange={(e) => set(l, f.key, e.target.value)} />}
                </label>
                <a className="translate-link" href={translateUrl(f.text, l)} target="_blank" rel="noopener noreferrer">{t('admin.trGoogle')} ↗</a>
              </div>
            )
          })}
          </div>
        </details>
      ))}
    </fieldset>
  )
}

/** Admin lists: which languages are still missing. */
export function MissingTranslations({ i18n, fields }: { i18n: I18nText | undefined; fields: Record<string, string | null | undefined> }) {
  const t = useT()
  const missing = missingLangs(i18n, fields)
  if (missing.length === 0) return null
  return <span className="badge badge--verify">🌐 {t('admin.trMissing', { langs: missing.map((l) => l.toUpperCase()).join(' ') })}</span>
}
