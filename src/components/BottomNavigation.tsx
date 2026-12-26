import { Link } from 'react-router-dom'
import { cx } from '@/utils/format'

export interface TabItem {
  to: string
  label: string
  icon: React.ReactNode
  active: boolean
  badge?: number
}

export function BottomNavigation({ items }: { items: TabItem[] }) {
  return (
    <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      {items.map((it) => (
        <Link key={it.to} to={it.to} aria-current={it.active ? 'page' : undefined} className={cx('flex h-15 flex-col items-center justify-center gap-0.5 text-[11px] font-bold', it.active ? 'text-primary-ink' : 'text-muted')}>
          <span className={cx('relative flex h-7 w-13 items-center justify-center rounded-full transition-colors [&>svg]:size-5', it.active && 'bg-primary-soft')}>
            {it.icon}
            {!!it.badge && <span className="absolute -top-0.5 left-1/2 ml-1 min-w-4 rounded-full bg-danger-solid px-1 text-center text-[10px] leading-4 text-white">{it.badge > 99 ? '99+' : it.badge}</span>}
          </span>
          {it.label}
        </Link>
      ))}
    </nav>
  )
}
