import { useLang, useT } from '../i18n'
import { hasArabic, translateUrl } from '../lib/i18nText'

/** «Translate» under a text that is still in Arabic while the visitor reads another language. Nothing is sent before the tap. */
export function TranslateLink({ text }: { text: string }) {
  const t = useT()
  const lang = useLang()
  if (lang === 'ar' || !hasArabic(text)) return null
  return <a className="translate-link" href={translateUrl(text, lang)} target="_blank" rel="noopener noreferrer">🌐 {t('common.translate')} ↗</a>
}
