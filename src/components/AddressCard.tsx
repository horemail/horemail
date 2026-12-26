import { useState } from 'react'
import { EllipsisVertical, Inbox, Pencil, Star, Trash2 } from 'lucide-react'
import { useIsMobile } from '@/hooks/useMediaQuery'
import type { Address } from '@/types'
import { ActionSheet } from './ActionSheet'
import { Badge, MAILBOX_COLORS } from './display'

interface Props {
  address: Address
  primary: boolean
  total: number
  unread: number
  onOpen: () => void
  onPrimary: () => void
  onEdit: () => void
  onDelete: () => void
}

export function AddressCard({ address: a, primary, total, unread, onOpen, onPrimary, onEdit, onDelete }: Props) {
  const mobile = useIsMobile()
  const [menu, setMenu] = useState(false)

  // Ponsel: baris ringkas; aksi ada di lembar menu.
  if (mobile)
    return (
      <li data-address={a.email} className="flex items-center gap-1 pr-1">
        <button className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left" onClick={onOpen} aria-label={`Buka inbox ${a.email}`}>
          <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: MAILBOX_COLORS[a.color % 8] }} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-bold">{a.displayName}</span>
              {primary && <Badge tone="lime">Utama</Badge>}
              {a.status !== 'active' && <Badge tone="danger">Ditangguhkan</Badge>}
            </span>
            <span className="block truncate text-[13px] text-muted">{a.email}</span>
          </span>
          {unread > 0 && <span className="min-w-6 rounded-full bg-primary px-1.5 text-center text-xs leading-5 font-bold text-white tabular-nums" aria-label={`${unread} belum dibaca`}>{unread}</span>}
        </button>
        <button className="icon-btn" aria-label={`Menu ${a.email}`} onClick={() => setMenu(true)}><EllipsisVertical className="size-5" /></button>
        <ActionSheet
          open={menu}
          onClose={() => setMenu(false)}
          title={a.displayName}
          actions={[
            { label: 'Buka inbox', icon: <Inbox />, onClick: onOpen },
            { label: 'Jadikan utama', icon: <Star />, disabled: primary || a.status !== 'active', onClick: onPrimary },
            { label: 'Edit nama dan warna', icon: <Pencil />, onClick: onEdit },
            { label: 'Hapus alamat', icon: <Trash2 />, danger: true, onClick: onDelete },
          ]}
        >
          <div className="mb-3 text-[13px] text-muted">
            <p className="break-all">{a.email}</p>
            <p>{total} email masuk, {unread} belum dibaca</p>
          </div>
        </ActionSheet>
      </li>
    )

  return (
    <li data-address={a.email} className="panel flex min-w-0 flex-col overflow-hidden">
      <span className="h-1" style={{ background: MAILBOX_COLORS[a.color % 8] }} />
      <div className="flex-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{a.displayName}</p>
            <p className="truncate text-xs text-muted" title={a.email}>{a.email}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {primary && <Badge tone="lime">Utama</Badge>}
            <Badge tone={a.status === 'active' ? 'success' : 'danger'}>{a.status === 'active' ? 'Aktif' : 'Ditangguhkan'}</Badge>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted tabular-nums"><b className="text-ink">{total}</b> email masuk, <b className={unread ? 'text-primary-ink' : 'text-ink'}>{unread}</b> belum dibaca</p>
      </div>
      <div className="flex items-center gap-1 border-t border-line px-2 py-1">
        <button className="btn btn-ghost !px-2 text-xs" onClick={onOpen}><Inbox className="size-3.5" /> Inbox</button>
        <span className="flex-1" />
        <button className="btn btn-ghost !px-2 text-xs" disabled={primary || a.status !== 'active'} onClick={onPrimary}><Star className="size-3.5" /> Jadikan utama</button>
        <button className="icon-btn" aria-label={`Edit ${a.email}`} title="Edit" onClick={onEdit}><Pencil className="size-4" /></button>
        <button className="icon-btn" aria-label={`Hapus ${a.email}`} title={primary ? 'Alamat utama tidak bisa dihapus' : 'Hapus'} onClick={onDelete}><Trash2 className="size-4" /></button>
      </div>
    </li>
  )
}
