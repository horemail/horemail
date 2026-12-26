import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { ThemeMode } from '@/types'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { prefs } from '@/lib/prefs'

interface ThemeValue {
  mode: ThemeMode
  dark: boolean
  setMode: (m: ThemeMode) => void
}

const Ctx = createContext<ThemeValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setState] = useState<ThemeMode>(prefs.getTheme)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const dark = mode === 'dark' || (mode === 'system' && systemDark)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  useEffect(() => {
    const sync = () => setState(prefs.getTheme())
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const setMode = (m: ThemeMode) => {
    prefs.setTheme(m)
    setState(m)
  }

  return <Ctx.Provider value={{ mode, dark, setMode }}>{children}</Ctx.Provider>
}

export const useTheme = () => useContext(Ctx)!
