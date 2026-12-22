// "محفوظاتي": saved listings. Without visitor accounts (flags.userAccounts off, decision by Yousef 22 Dec 2026)
// they are kept on the phone/browser only (localStorage `dalilak.saved`, newest first, no login, nothing sent anywhere).
// With accounts on and logged in: table favorites (RLS: own rows only).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'
import { flags } from './flags'

const LOCAL_KEY = 'dalilak.saved'
export const savedOnDevice = !flags.userAccounts

/** Saved ids on this device, newest first (bad or missing data = empty). */
export function readLocalSaved(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x) && x > 0) : []
  } catch {
    return []
  }
}

/** Add (to the front) or remove an id; returns the new list. */
export function toggleSavedId(list: number[], id: number): number[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]
}

interface FavState {
  ids: Set<number>
  /** Saved ids, newest first (device mode; server mode: any order). */
  order: number[]
  loaded: boolean
  toggle: (listingId: number) => Promise<void>
}

const FavContext = createContext<FavState>({ ids: new Set(), order: [], loaded: false, toggle: async () => undefined })
export const useFavorites = () => useContext(FavContext)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  return savedOnDevice ? <DeviceFavorites>{children}</DeviceFavorites> : <AccountFavorites>{children}</AccountFavorites>
}

function DeviceFavorites({ children }: { children: ReactNode }) {
  const [order, setOrder] = useState<number[]>([])
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    // browser only (never pre-rendered); other tabs keep in step
    setOrder(readLocalSaved())
    setLoaded(true)
    const onStorage = (e: StorageEvent) => { if (e.key === LOCAL_KEY) setOrder(readLocalSaved()) }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  const toggle = useCallback(async (listingId: number) => {
    const next = toggleSavedId(readLocalSaved(), listingId)
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(next)) } catch { /* private mode: keep it for this visit */ }
    setOrder(next)
  }, [])
  const value = useMemo(() => ({ ids: new Set(order), order, loaded, toggle }), [order, loaded, toggle])
  return <FavContext.Provider value={value}>{children}</FavContext.Provider>
}

function AccountFavorites({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const userId = session?.user.id ?? null
  const [ids, setIds] = useState<Set<number>>(new Set())
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setIds(new Set())
    setLoaded(false)
    if (!supabase || !userId) return
    let alive = true
    supabase
      .from('favorites')
      .select('listing_id')
      .then(({ data }) => {
        if (!alive) return
        setIds(new Set((data ?? []).map((r) => r.listing_id as number)))
        setLoaded(true)
      })
    return () => { alive = false }
  }, [userId])

  const toggle = useCallback(async (listingId: number) => {
    if (!supabase || !userId) return
    const has = ids.has(listingId)
    // optimistic update, rolled back on error
    setIds((prev) => {
      const next = new Set(prev)
      if (has) next.delete(listingId)
      else next.add(listingId)
      return next
    })
    const { error } = has
      ? await supabase.from('favorites').delete().eq('listing_id', listingId)
      : await supabase.from('favorites').insert({ listing_id: listingId })
    if (error) {
      setIds((prev) => {
        const next = new Set(prev)
        if (has) next.add(listingId)
        else next.delete(listingId)
        return next
      })
    }
  }, [ids, userId])

  const value = useMemo(() => ({ ids, order: [...ids], loaded, toggle }), [ids, loaded, toggle])
  return <FavContext.Provider value={value}>{children}</FavContext.Provider>
}
