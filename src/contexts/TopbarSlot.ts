import { createContext, useContext } from 'react'

/** Di ponsel, aksi halaman dipindahkan ke topbar agar hanya ada satu header. */
export const TopbarSlotContext = createContext<HTMLElement | null>(null)
export const useTopbarSlot = () => useContext(TopbarSlotContext)
