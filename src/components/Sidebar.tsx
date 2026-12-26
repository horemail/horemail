import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { cx } from '@/utils/format'

export interface NavItem {
  to: string
  label: string
  icon: ReactNode
  badge?: number
  end?: boolean
}

export function NavList({ items, collapsed, onNavigate, tone = 'user' }: { items: NavItem[]; collapsed?: boolean; onNavigate?: () => void; tone?: 'user' | 'admin' }) {
  return (
    <ul className="space-y-0.5">
      {items.map((it) => (
        <li key={it.to}>
          <NavLink
            to={it.to}
            end={it.end}
            onClick={onNavigate}
            title={collapsed ? it.label : undefined}
            aria-label={it.label}
            className={({ isActive }) =>
              cx(
                'relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-semibold transition-colors [&>svg]:size-4.5 [&>svg]:shrink-0',
                collapsed && 'justify-center !px-0',
                tone === 'user'
                  ? isActive ? 'bg-primary text-white' : 'text-muted hover:bg-surface-2 hover:text-ink'
                  : isActive ? 'bg-lime text-[#17210a]' : 'text-[#b9bce6] hover:bg-white/8 hover:text-white',
              )
            }
          >
            {it.icon}
            {!collapsed && <span className="min-w-0 flex-1 truncate">{it.label}</span>}
            {!!it.badge && (
              collapsed
                ? <span className="absolute top-1 right-1.5 size-2 rounded-full bg-cyan" />
                : <span className="rounded-md bg-lime px-1.5 text-[11px] leading-4 font-extrabold text-[#1d2a00] tabular-nums">{it.badge}</span>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}
