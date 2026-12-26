import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { ComposeModal } from '@/components/ComposeModal'
import type { ComposeInput } from '@/types'

export type ComposeSeed = Partial<ComposeInput>

const Ctx = createContext<((seed?: ComposeSeed) => void) | null>(null)

export function ComposeProvider({ children }: { children: ReactNode }) {
  const [seed, setSeed] = useState<{ key: number; value: ComposeSeed } | null>(null)
  const [open, setOpen] = useState(false)
  const compose = useCallback((value: ComposeSeed = {}) => {
    setSeed({ key: Date.now(), value })
    setOpen(true)
  }, [])
  return (
    <Ctx.Provider value={compose}>
      {children}
      {seed && <ComposeModal key={seed.key} open={open} seed={seed.value} onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  )
}

export const useCompose = () => useContext(Ctx)!
