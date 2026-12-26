import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Address, User } from '@/types'
import { useDb } from '@/hooks/useDb'
import { addressesForUser } from '@/lib/address'
import { prefs } from '@/lib/prefs'

interface Value {
  addresses: Address[]
  /** 'all' atau ID alamat. */
  activeId: string
  active?: Address
  setActive: (id: string) => void
}

const Ctx = createContext<Value | null>(null)

export function ActiveAddressProvider({ user, children }: { user: User; children: ReactNode }) {
  const d = useDb()
  const addresses = addressesForUser(d, user.id)
  const [stored, setStored] = useState(() => prefs.getActiveAddress(user.id))
  const active = addresses.find((a) => a.id === stored)
  const setActive = (id: string) => {
    prefs.setActiveAddress(user.id, id)
    setStored(id)
  }
  return <Ctx.Provider value={{ addresses, activeId: active ? stored : 'all', active, setActive }}>{children}</Ctx.Provider>
}

export const useActiveAddress = () => useContext(Ctx)!
