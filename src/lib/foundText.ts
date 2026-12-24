import { CATEGORIES } from '../data/categories'
import { cityLabel } from '../data/cities'
import { useLang, useT } from '../i18n'
import type { BrunoQuery, Picked } from './askBruno'

/** One sentence on the places found («مساجد · بروكسل: لقيت 15»), honest when they are not exactly what was asked.
 *  Used by «اسأل برونو» and by the search on Home. */
export function useFoundText() {
  const t = useT()
  const lang = useLang()
  return (q: BrunoQuery, found: Picked<unknown>): string => {
    const n = found.places.length
    const kinds = q.kinds.map((k) => t(CATEGORIES.some((c) => c.slug === k) ? `categories.${k}` : `bruno.kind_${k}`)).join(' + ')
    const said = q.words.filter((w) => !found.missing.includes(w)).map((w) => w.raw).join(' ')
    const what = [kinds, said && `«${said}»`].filter(Boolean).join(' ')
    const where = q.city ? cityLabel(q.city, lang) : q.province ? t(`provinces.${q.province}`) : ''
    if (n === 0) return t('bruno.askEmpty', { what })
    const word = found.missing.length <= 2 ? found.missing.map((w) => w.raw).join(' ') : '' // a long sentence: no use repeating it
    if (word) return t(found.where === 'wider' ? 'bruno.askMissingWider' : 'bruno.askMissing', { word, what: found.where === 'asked' && where ? `${kinds} · ${where}` : kinds, where, n })
    if (found.where === 'wider') return t('bruno.askWider', { what, where, n })
    return t('bruno.askCount', { what: where ? `${what} · ${where}` : what, n })
  }
}
