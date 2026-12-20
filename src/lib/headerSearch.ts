import { createContext, useContext } from 'react'

/** Text of the search box in the header (Home: places, Buy & Sell: ads). The page reads and sets it. */
export interface HeaderSearch { q: string; setQ: (q: string) => void }

export const HeaderSearchContext = createContext<HeaderSearch>({ q: '', setQ: () => {} })

export const useHeaderSearch = () => useContext(HeaderSearchContext)

/** Pages that show the search box in the header, by path without the language prefix. */
export function headerSearchKind(rest: string): 'places' | 'market' | null {
  if (rest === '/' || rest === '') return 'places'
  if (rest === '/market') return 'market'
  return null
}
