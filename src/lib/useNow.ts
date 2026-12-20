import { useEffect, useState } from 'react'

/** The current time, null until the page runs in the browser (pre-rendered HTML must not depend on the clock).
 *  Ticks every `ms` so time-based text moves on by itself while the page stays open. */
export function useNow(ms = 30000): Date | null {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}
