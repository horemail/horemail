import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { ConfirmDialog, type ConfirmOptions } from '@/components/ConfirmDialog'

type Ask = (options: ConfirmOptions) => Promise<boolean>
const Ctx = createContext<Ask | null>(null)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const [open, setOpen] = useState(false)
  const resolver = useRef<(v: boolean) => void>(null)

  const ask = useCallback<Ask>((next) => {
    setOptions(next)
    setOpen(true)
    return new Promise<boolean>((resolve) => (resolver.current = resolve))
  }, [])

  const done = (value: boolean) => {
    setOpen(false)
    resolver.current?.(value)
    resolver.current = null
  }

  return (
    <Ctx.Provider value={ask}>
      {children}
      {options && <ConfirmDialog open={open} {...options} onResult={done} />}
    </Ctx.Provider>
  )
}

export const useConfirm = () => useContext(Ctx)!
