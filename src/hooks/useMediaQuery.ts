import { useSyncExternalStore } from 'react'

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
  )
}

/** Di bawah breakpoint `md`: memakai tata letak khusus ponsel. */
export const useIsMobile = () => useMediaQuery('(max-width: 767px)')
