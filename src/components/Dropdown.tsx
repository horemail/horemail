import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { usePresence } from '@/hooks/usePresence'
import { cx } from '@/utils/format'

interface Props {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'left' | 'right'
  up?: boolean
  width?: string
  className?: string
}

export function Dropdown({ trigger, children, align = 'right', up, width = 'w-52', className }: Props) {
  const [open, setOpen] = useState(false)
  const { mounted, closing } = usePresence(open, 130)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        root.current?.querySelector<HTMLElement>('button')?.focus()
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      const items = [...(root.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]
      if (!items.length) return
      e.preventDefault()
      const i = items.indexOf(document.activeElement as HTMLElement)
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]!.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key)
    }
  }, [open])

  return (
    <div ref={root} className={cx('relative', className)}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {mounted && (
        <div
          role="menu"
          className={cx(
            'anim-pop absolute z-40 max-h-[60dvh] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-pop',
            width,
            align === 'right' ? 'right-0' : 'left-0',
            up ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
            closing && 'closing pointer-events-none',
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ icon, children, onClick, danger, checked }: { icon?: ReactNode; children: ReactNode; onClick: () => void; danger?: boolean; checked?: boolean }) {
  return (
    <button
      role={checked === undefined ? 'menuitem' : 'menuitemradio'}
      aria-checked={checked}
      onClick={onClick}
      className={cx('flex min-h-8.5 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[13px] hover:bg-surface-2 focus-visible:bg-surface-2', danger && 'text-danger')}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {checked && <Check className="size-4 text-primary-ink" />}
    </button>
  )
}

export function FilterDropdown<T extends string>({ label, value, options, onChange, icon, align }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  icon?: ReactNode
  align?: 'left' | 'right'
}) {
  const current = options.find((o) => o.value === value)
  return (
    <Dropdown
      align={align}
      trigger={({ open, toggle }) => (
        <button className="btn btn-outline px-2.5 font-medium" aria-haspopup="menu" aria-expanded={open} aria-label={`${label}: ${current?.label}`} onClick={toggle}>
          {icon}
          <span className="max-w-32 truncate">{current?.label}</span>
          <ChevronDown className="size-3.5 text-muted" />
        </button>
      )}
    >
      {(close) =>
        options.map((o) => (
          <MenuItem key={o.value} checked={o.value === value} onClick={() => (onChange(o.value), close())}>
            {o.label}
          </MenuItem>
        ))
      }
    </Dropdown>
  )
}
