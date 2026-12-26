import { useEffect, useState } from 'react'

/** Menahan elemen tetap terpasang sebentar agar animasi keluar sempat berjalan. */
export function usePresence(open: boolean, ms = 160) {
  const [mounted, setMounted] = useState(open)
  useEffect(() => {
    if (open) return setMounted(true)
    const t = setTimeout(() => setMounted(false), ms)
    return () => clearTimeout(t)
  }, [open, ms])
  return { mounted: open || mounted, closing: !open && mounted }
}
