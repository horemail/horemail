import { useState } from 'react'
import { ChevronDown, ChevronsUpDown, Inbox, Settings2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useActiveAddress } from '@/contexts/ActiveAddressContext'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { unreadByAddress } from '@/lib/mail'
import { cx } from '@/utils/format'
import { Dot } from './display'
import { Dropdown, MenuItem } from './Dropdown'
import { Modal } from './Modal'

/** Daftar alamat dengan unread dan status aktif (sidebar dan drawer). */
export function AddressRail({ onPick }: { onPick?: () => void }) {
  const { addresses, activeId, setActive } = useActiveAddress()
  const unread = unreadByAddress(useDb())
  const total = addresses.reduce((n, a) => n + (unread.get(a.id) ?? 0), 0)
  const row = (id: string, content: React.ReactNode, count: number, title: string) => (
    <li key={id}>
      <button
        type="button"
        aria-current={activeId === id}
        title={title}
        onClick={() => (setActive(id), onPick?.())}
        className={cx('flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors max-md:min-h-12 max-md:gap-3', activeId === id ? 'bg-primary-soft' : 'hover:bg-surface-2')}
      >
        {content}
        {count > 0 && <span className="rounded-md bg-lime px-1.5 text-[11px] leading-4 font-extrabold text-[#1d2a00] tabular-nums">{count}</span>}
      </button>
    </li>
  )
  return (
    <ul className="space-y-0.5" aria-label="Alamat email">
      {row('all', <><Inbox className="size-3.5 shrink-0 text-muted" /><span className="min-w-0 flex-1 truncate text-[13px] font-semibold">Semua alamat</span></>, total, 'Semua alamat')}
      {addresses.map((a) =>
        row(
          a.id,
          <>
            <Dot color={a.color} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[12.5px] font-semibold">{a.displayName}{a.status !== 'active' && <span className="text-danger"> (ditangguhkan)</span>}</span>
              <span className="block truncate text-[11px] text-muted">{a.email}</span>
            </span>
          </>,
          unread.get(a.id) ?? 0,
          a.email,
        ),
      )}
    </ul>
  )
}

export function AddressSwitcher() {
  const { addresses, activeId, setActive, active } = useActiveAddress()
  const unread = unreadByAddress(useDb())
  const navigate = useNavigate()
  const mobile = useIsMobile()
  const [sheet, setSheet] = useState(false)

  if (mobile)
    return (
      <>
        <button className="flex h-10 min-w-0 items-center gap-2 rounded-full bg-surface-2 pr-3 pl-3.5 text-[13px] font-bold" aria-haspopup="dialog" aria-label="Pindah alamat" onClick={() => setSheet(true)}>
          {active ? <Dot color={active.color} /> : <Inbox className="size-4 shrink-0" />}
          <span className="min-w-0 truncate">{active ? active.email : 'Semua alamat'}</span>
          <ChevronDown className="size-4 shrink-0 text-muted" />
        </button>
        <Modal open={sheet} onClose={() => setSheet(false)} title="Pilih alamat">
          <AddressRail onPick={() => setSheet(false)} />
          <button className="btn btn-outline mt-3 w-full" onClick={() => (setSheet(false), navigate('/app/addresses'))}><Settings2 className="size-4" /> Kelola alamat</button>
        </Modal>
      </>
    )

  return (
    <Dropdown
      align="left"
      width="w-72"
      className="min-w-0"
      trigger={({ open, toggle }) => (
        <button className="btn btn-outline max-w-full !justify-start" aria-haspopup="menu" aria-expanded={open} aria-label="Pindah alamat" onClick={toggle}>
          {active ? <Dot color={active.color} /> : <Inbox className="size-3.5" />}
          <span className="min-w-0 truncate">{active ? active.email : 'Semua alamat'}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-muted" />
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuItem icon={<Inbox className="size-3.5" />} checked={activeId === 'all'} onClick={() => (setActive('all'), close())}>Semua alamat</MenuItem>
          {addresses.map((a) => (
            <MenuItem key={a.id} icon={<Dot color={a.color} />} checked={activeId === a.id} onClick={() => (setActive(a.id), close())}>
              {a.email}{unread.get(a.id) ? <b className="ml-1.5 text-primary-ink">{unread.get(a.id)}</b> : null}
            </MenuItem>
          ))}
          <div className="my-1 border-t border-line" />
          <MenuItem icon={<Settings2 className="size-3.5" />} onClick={() => (close(), navigate('/app/addresses'))}>Kelola alamat</MenuItem>
        </>
      )}
    </Dropdown>
  )
}
