import { useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useOverlay } from '@/hooks/useOverlay'
import { usePresence } from '@/hooks/usePresence'
import { cx } from '@/utils/format'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  /** Layar penuh (dipakai tulis email di ponsel). */
  full?: boolean
  header?: ReactNode
  bodyClass?: string
}

/** Modal: dialog di desktop, lembar bawah di ponsel. */
export function Modal({ open, onClose, title, children, footer, wide, full, header, bodyClass }: Props) {
  const { mounted, closing } = usePresence(open)
  const ref = useOverlay<HTMLDivElement>(open, onClose)
  const titleId = useId()
  if (!mounted) return null
  return createPortal(
    <div className={cx('fixed inset-0 z-60 flex items-end justify-center sm:items-center sm:p-4', closing && 'closing pointer-events-none')}>
      <div className="anim-fade absolute inset-0 bg-[#080a1f]/55" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          'anim-sheet relative flex w-full flex-col bg-surface shadow-pop outline-none',
          full ? 'h-dvh' : cx('max-h-[92dvh] rounded-t-2xl border border-line sm:rounded-2xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md'),
        )}
      >
        {header ? (
          <header className="flex items-center gap-1 border-b border-line px-2 py-2">
            <h2 id={titleId} className="sr-only">{title}</h2>
            {header}
          </header>
        ) : (
          <header className="flex items-center justify-between gap-2 border-b border-line py-2 pr-2 pl-4">
            <h2 id={titleId} className="min-w-0 truncate text-base font-bold">{title}</h2>
            <button className="icon-btn" aria-label="Tutup" onClick={onClose}><X className="size-4.5" /></button>
          </header>
        )}
        <div className={cx('min-h-0 flex-1 overflow-y-auto', bodyClass ?? 'p-4 pb-[max(1rem,env(safe-area-inset-bottom))]')}>{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ open, onClose, side = 'right', label, children }: { open: boolean; onClose: () => void; side?: 'left' | 'right'; label: string; children: ReactNode }) {
  const { mounted, closing } = usePresence(open)
  const ref = useOverlay<HTMLDivElement>(open, onClose)
  if (!mounted) return null
  return createPortal(
    <div className={cx('fixed inset-0 z-50 flex', side === 'right' && 'justify-end', closing && 'closing pointer-events-none')}>
      <div className="anim-fade absolute inset-0 bg-[#080a1f]/55" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cx('relative h-full overflow-y-auto bg-surface shadow-pop outline-none', side === 'left' ? 'anim-drawer-left w-[17rem] max-w-[85vw]' : 'anim-drawer-right w-full max-w-md border-l border-line')}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
