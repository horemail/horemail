import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import type { NoticeType } from '@/types'
import { cx, uid } from '@/utils/format'
export { errorMessage } from '@/utils/errors'

interface Toast {
  id: string
  type: NoticeType
  message: string
  action?: { label: string; run: () => void }
  closing?: boolean
}

type Show = (message: string, action?: Toast['action']) => void
type ToastApi = Record<NoticeType, Show>

const Ctx = createContext<ToastApi | null>(null)
const icons = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info }
const tone = { success: 'text-success', error: 'text-danger', warning: 'text-warning', info: 'text-blue' }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])

  const dismiss = useCallback((id: string) => {
    setItems((list) => list.map((t) => (t.id === id ? { ...t, closing: true } : t)))
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 180)
  }, [])

  const api = useMemo<ToastApi>(() => {
    const make =
      (type: NoticeType): Show =>
      (message, action) => {
        const id = uid('T')
        setItems((list) => [...list.slice(-2), { id, type, message, action }])
        setTimeout(() => dismiss(id), action ? 6000 : 4000)
      }
    return { success: make('success'), error: make('error'), warning: make('warning'), info: make('info') }
  }, [dismiss])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-100 flex flex-col items-center gap-2 md:inset-x-auto md:top-15 md:right-4 md:bottom-auto md:items-end">
        {items.map((t) => {
          const Icon = icons[t.type]
          return (
            <div
              key={t.id}
              role={t.type === 'error' ? 'alert' : 'status'}
              data-toast={t.type}
              className={cx('anim-pop pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl border border-line bg-surface py-2.5 pr-2 pl-3 shadow-pop', t.closing && 'closing')}
            >
              <Icon className={cx('mt-0.5 size-4.5 shrink-0', tone[t.type])} />
              <p className="min-w-0 flex-1 text-[13px] break-words">{t.message}</p>
              {t.action && (
                <button className="link shrink-0 text-[13px]" onClick={() => (t.action!.run(), dismiss(t.id))}>
                  {t.action.label}
                </button>
              )}
              <button aria-label="Tutup notifikasi" className="shrink-0 rounded p-0.5 text-muted hover:text-ink" onClick={() => dismiss(t.id)}>
                <X className="size-4" />
              </button>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)!
