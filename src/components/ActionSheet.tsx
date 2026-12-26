import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cx } from '@/utils/format'
import { Modal } from './Modal'

export interface SheetAction {
  label: string
  icon?: ReactNode
  onClick: () => void
  danger?: boolean
  disabled?: boolean
  checked?: boolean
  badge?: number
}

/** Lembar aksi bawah: tempat aksi sekunder agar baris daftar tetap bersih. */
export function ActionSheet({ open, onClose, title, actions, children }: { open: boolean; onClose: () => void; title: string; actions: SheetAction[]; children?: ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {children}
      <ul className="-mx-2 -my-2">
        {actions.map((a) => (
          <li key={a.label}>
            <button
              type="button"
              disabled={a.disabled}
              aria-current={a.checked || undefined}
              onClick={() => (onClose(), a.onClick())}
              className={cx(
                'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[14.5px] font-semibold active:bg-surface-2 disabled:opacity-40 [&>svg]:size-5 [&>svg]:shrink-0',
                a.danger ? 'text-danger' : a.checked ? 'bg-primary-soft text-primary-ink' : '',
              )}
            >
              {a.icon}
              <span className="min-w-0 flex-1 truncate">{a.label}</span>
              {!!a.badge && <span className="rounded-md bg-lime px-1.5 text-xs font-extrabold text-[#1d2a00] tabular-nums">{a.badge}</span>}
              {a.checked && <Check />}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
