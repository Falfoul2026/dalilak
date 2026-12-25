import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import { createContext, useContext } from 'react'
import ar from './locales/ar.json'
import fr from './locales/fr.json'
import nl from './locales/nl.json'
import en from './locales/en.json'
import de from './locales/de.json'
import es from './locales/es.json'
import it from './locales/it.json'
import { DEFAULT_LANG, type Lang } from './langs'

export const resources = {
  ar: { translation: ar },
  fr: { translation: fr },
  nl: { translation: nl },
  en: { translation: en },
  // The admin pages are not translated into these three: they show the English words.
  de: { translation: { ...de, admin: en.admin } },
  es: { translation: { ...es, admin: en.admin } },
  it: { translation: { ...it, admin: en.admin } },
} as const

i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANG,
  fallbackLng: { de: ['en'], es: ['en'], it: ['en'], default: [DEFAULT_LANG] },
  interpolation: { escapeValue: false },
  initAsync: false,
})

/** The language comes from the URL, not from global state, so pre-rendering
 *  "/", "/fr", "/nl", "/en"… in one build never mixes languages. */
export const LangContext = createContext<Lang>(DEFAULT_LANG)
export const useLang = () => useContext(LangContext)

export function useT() {
  const lang = useLang()
  return useTranslation(undefined, { lng: lang }).t
}

export default i18n
