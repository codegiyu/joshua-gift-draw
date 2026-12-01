import { useEffect, useState } from 'react'

/** Null on the server and first render, so hydration always matches. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])
  return now
}
