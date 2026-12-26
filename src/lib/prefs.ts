/** Preferensi tampilan per perangkat. Bukan data akun dan bukan data sensitif. */
import type { ThemeMode } from '@/types'

const PREFIX = 'horemail:'

function get(key: string) {
  try {
    return localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

function set(key: string, value: string) {
  try {
    localStorage.setItem(PREFIX + key, value)
  } catch {
    /* penyimpanan diblokir: preferensi tidak diingat */
  }
}

export const prefs = {
  getTheme: () => (get('theme') as ThemeMode | null) ?? 'system',
  setTheme: (mode: ThemeMode) => set('theme', mode),
  getSidebarCollapsed: (area: 'user' | 'admin') => get(`sidebar:${area}`) === '1',
  setSidebarCollapsed: (area: 'user' | 'admin', value: boolean) => set(`sidebar:${area}`, value ? '1' : '0'),
  getActiveAddress: (userId: string) => get(`address:${userId}`) ?? 'all',
  setActiveAddress: (userId: string, id: string) => set(`address:${userId}`, id),
}
