import type { Address } from '@/types'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { cx } from '@/utils/format'
import { MAILBOX_COLORS } from './display'

/** "Kotak pos": satu petak per slot alamat, diwarnai sesuai alamat yang mengisinya. */
export function SlotMeter({ addresses, max, onEmptyClick, onPick }: { addresses: Address[]; max: number; onEmptyClick?: () => void; onPick?: (a: Address) => void }) {
  const mobile = useIsMobile()
  const cells = Math.max(max, addresses.length)
  // Ponsel: satu garis ringkas, tanpa petak yang membungkus ke baris kedua.
  if (mobile)
    return (
      <div>
        <div className="flex h-2 gap-0.5" aria-hidden>
          {Array.from({ length: cells }, (_, i) => (
            <span key={i} className="flex-1 rounded-full bg-surface-2" style={addresses[i] && { background: MAILBOX_COLORS[addresses[i].color % 8] }} />
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted"><b className="text-ink tabular-nums">{addresses.length} dari {max}</b> slot alamat terpakai</p>
      </div>
    )
  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(1.75rem,1fr))] gap-1.5">
        {Array.from({ length: cells }, (_, i) => {
          const a = addresses[i]
          if (!a)
            return (
              <button key={i} type="button" disabled={!onEmptyClick} onClick={onEmptyClick} aria-label={`Slot ${i + 1} kosong, tambah alamat`} className="aspect-square rounded-md border border-dashed border-line text-muted enabled:hover:border-primary enabled:hover:text-primary-ink">
                +
              </button>
            )
          return (
            <button
              key={a.id}
              type="button"
              title={a.email}
              aria-label={a.email}
              onClick={() => onPick?.(a)}
              className={cx('aspect-square rounded-md text-xs font-extrabold text-white uppercase transition-transform hover:-translate-y-0.5', i >= max && 'outline-2 outline-offset-1 outline-dashed outline-danger')}
              style={{ background: MAILBOX_COLORS[a.color % 8] }}
            >
              {a.email[0]}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-xs text-muted">
        <b className="text-ink tabular-nums">{addresses.length} dari {max}</b> slot alamat terpakai
        {addresses.length > max && '. Alamat di atas batas tetap aktif, tetapi tidak bisa menambah baru.'}
        {addresses.length === max && '. Batas maksimal tercapai.'}
      </p>
    </div>
  )
}
