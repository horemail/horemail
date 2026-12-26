import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from '@/contexts/ThemeProvider'
import type { ThemeMode } from '@/types'
import { Dropdown, MenuItem } from './Dropdown'
import { Segmented } from './form'

export const themeOptions: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { value: 'light', label: 'Terang', icon: <Sun className="size-4" /> },
  { value: 'dark', label: 'Gelap', icon: <Moon className="size-4" /> },
  { value: 'system', label: 'Sistem', icon: <Monitor className="size-4" /> },
]

export function ThemeMenu() {
  const { mode, dark, setMode } = useTheme()
  return (
    <Dropdown
      width="w-40"
      trigger={({ open, toggle }) => (
        <button className="icon-btn" aria-label="Ganti tema" aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
          {dark ? <Moon className="size-4.5" /> : <Sun className="size-4.5" />}
        </button>
      )}
    >
      {(close) => themeOptions.map((o) => <MenuItem key={o.value} icon={o.icon} checked={mode === o.value} onClick={() => (setMode(o.value), close())}>{o.label}</MenuItem>)}
    </Dropdown>
  )
}

export function ThemeChoice() {
  const { mode, setMode } = useTheme()
  return <Segmented label="Tema" value={mode} options={themeOptions} onChange={setMode} />
}
