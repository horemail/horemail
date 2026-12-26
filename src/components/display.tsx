import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Loader2, Mail, Sparkles, AtSign } from 'lucide-react'
import type { PlatformSettings } from '@/types'
import { cx, initials } from '@/utils/format'
import { useTopbarSlot } from '@/contexts/TopbarSlot'
import { useIsMobile } from '@/hooks/useMediaQuery'

export const MAILBOX_COLORS = ['#5b2eff', '#1f6fff', '#0e9fb5', '#0f9f6e', '#d97706', '#e5484d', '#d6409f', '#5f8a0a']

export const Dot = ({ color, className }: { color: number; className?: string }) => (
  <span className={cx('inline-block size-2.5 shrink-0 rounded-[3px]', className)} style={{ background: MAILBOX_COLORS[color % 8] }} />
)

export function Avatar({ name, color, size = 32 }: { name: string; color: number; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36, background: MAILBOX_COLORS[color % 8] }}
    >
      {initials(name)}
    </span>
  )
}

const tones = {
  neutral: 'bg-surface-2 text-muted',
  primary: 'bg-primary-soft text-primary-ink',
  success: 'bg-emerald-500/12 text-success',
  warning: 'bg-amber-500/14 text-warning',
  danger: 'bg-red-500/12 text-danger',
  lime: 'bg-lime text-[#1d2a00]',
}

export const Badge = ({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] leading-4 font-bold whitespace-nowrap', tones[tone])}>{children}</span>
)

export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cx('size-4 animate-spin', className)} />

export function Logo({ settings, size = 28, hideName, onDark }: { settings: PlatformSettings; size?: number; hideName?: boolean; onDark?: boolean }) {
  const Icon = settings.logo === 'spark' ? Sparkles : settings.logo === 'at' ? AtSign : Mail
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span className="relative inline-flex shrink-0 items-center justify-center rounded-[9px] bg-primary text-white" style={{ width: size, height: size }}>
        <Icon style={{ width: size * 0.56, height: size * 0.56 }} strokeWidth={2.3} />
        <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-lime" />
      </span>
      {!hideName && <span className={cx('truncate font-display text-[17px] font-extrabold tracking-tight', onDark && 'text-white')}>{settings.platformName}</span>}
    </span>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  const slot = useTopbarSlot()
  const mobile = useIsMobile()
  // Judul sudah terlihat di topbar ponsel; h1 ini hanya untuk pembaca layar.
  if (mobile)
    return (
      <>
        <h1 className="sr-only">{title}</h1>
        {slot && actions && createPortal(actions, slot)}
      </>
    )
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div className="min-w-0">
        <h1 className="text-xl font-extrabold">{title}</h1>
        {description && <p className="text-[13px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon, title, hint, action }: { icon: ReactNode; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary-ink [&>svg]:size-5">{icon}</span>
      <p className="font-display text-[15px] font-bold">{title}</p>
      {hint && <p className="mt-0.5 max-w-xs text-[13px] text-muted">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export function ListSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-3">
          <div className="skeleton size-8 shrink-0 !rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="skeleton h-2.5 w-1/3" />
            <div className="skeleton h-2.5" style={{ width: `${55 + ((i * 17) % 40)}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function StatCard({ label, value, icon, color, onClick }: { label: string; value: ReactNode; icon: ReactNode; color: string; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={cx('panel flex min-w-0 items-center gap-3 p-3 text-left', onClick && 'transition-transform hover:-translate-y-0.5')}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg [&>svg]:size-4.5" style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-xl leading-6 font-extrabold tabular-nums">{value}</span>
        <span className="block truncate text-xs text-muted">{label}</span>
      </span>
    </Tag>
  )
}

export function Accordion({ items }: { items: { title: string; body: ReactNode }[] }) {
  return (
    <div className="divide-y divide-line rounded-lg border border-line">
      {items.map((it) => (
        <details key={it.title} className="group">
          <summary className="flex list-none items-center justify-between gap-2 px-3 py-2.5 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
            {it.title}
            <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="anim-page px-3 pb-3 text-[13px] text-muted">{it.body}</div>
        </details>
      ))}
    </div>
  )
}

/** Ringkasan angka untuk ponsel: satu panel, tiga kolom. */
export function CompactStats({ items }: { items: { label: string; value: ReactNode; onClick?: () => void }[] }) {
  return (
    <div className="panel grid grid-cols-3 gap-px overflow-hidden !bg-line">
      {items.map((s) => {
        const Tag = s.onClick ? 'button' : 'div'
        return (
          <Tag key={s.label} onClick={s.onClick} className="flex min-w-0 flex-col items-center bg-surface px-1 py-2.5 text-center active:bg-surface-2">
            <span className="font-display text-xl leading-6 font-extrabold tabular-nums">{s.value}</span>
            <span className="max-w-full truncate text-[11.5px] text-muted">{s.label}</span>
          </Tag>
        )
      })}
    </div>
  )
}
