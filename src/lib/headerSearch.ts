import { createContext, useContext } from 'react'

/** Text of the search box in the header (Home: places, Buy & Sell: ads). The page reads and sets it. */
export interface HeaderSearch { q: string; setQ: (q: string) => void }

export const HeaderSearchContext = createContext<HeaderSearch>({ q: '', setQ: () => {} })

export const useHeaderSearch = () => useContext(HeaderSearchContext)

/** Pages that show the search box in the header, by path without the language prefix. */
export type HeaderSearchKind = 'places' | 'market' | 'housing' | 'shops' | 'pros'
export function headerSearchKind(rest: string): HeaderSearchKind | null {
  if (rest === '/' || rest === '') return 'places'
  if (rest === '/market') return 'market'
  if (rest === '/housing') return 'housing'
  if (rest === '/shops-for-sale') return 'shops'
  if (rest === '/pros') return 'pros'
  return null
}
