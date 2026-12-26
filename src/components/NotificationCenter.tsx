import { useState } from 'react'
import { Link } from 'react-router-dom'
import { backend } from '@backend'
import { Bell, BellOff, CheckCheck, Check, EllipsisVertical, Trash2, AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import type { Notice } from '@/types'
import { useAction } from '@/hooks/useAction'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { cx, timeAgo } from '@/utils/format'
import { ActionSheet } from './ActionSheet'
import { EmptyState } from './display'
import { Dropdown } from './Dropdown'

const icons = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info }
const tone = { success: 'text-success', error: 'text-danger', warning: 'text-warning', info: 'text-blue' }

export function NoticeItem({ n }: { n: Notice }) {
  const Icon = icons[n.type]
  const mobile = useIsMobile()
  const [menu, setMenu] = useState(false)
  const run = useAction()
  const toggle = () => void run(() => backend.notices.setRead([n.id], !n.read))
  const remove = () => void run(() => backend.notices.remove([n.id]))
  return (
    <li className={cx('flex gap-2.5 px-3 py-2.5', !n.read && 'bg-primary-soft/50')}>
      <Icon className={cx('mt-0.5 size-4 shrink-0', tone[n.type])} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold">{n.title}{!n.read && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-primary align-middle" aria-label="belum dibaca" />}</p>
        <p className="text-[13px] break-words text-muted">{n.message}</p>
        <p className="text-[11px] text-muted">{timeAgo(n.at)}</p>
      </div>
      {mobile ? (
        <>
          <button className="icon-btn -mr-1.5 shrink-0 text-muted" aria-label={`Menu notifikasi ${n.title}`} onClick={() => setMenu(true)}><EllipsisVertical className="size-4.5" /></button>
          <ActionSheet
            open={menu}
            onClose={() => setMenu(false)}
            title={n.title}
            actions={[
              { label: n.read ? 'Tandai belum dibaca' : 'Tandai sudah dibaca', icon: <Check />, onClick: toggle },
              { label: 'Hapus notifikasi', icon: <Trash2 />, danger: true, onClick: remove },
            ]}
          />
        </>
      ) : (
        <div className="flex shrink-0 items-start">
          <button className="icon-btn" aria-label={n.read ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'} title={n.read ? 'Tandai belum dibaca' : 'Tandai dibaca'} onClick={toggle}>
            <Check className={cx('size-4', n.read && 'text-success')} />
          </button>
          <button className="icon-btn" aria-label="Hapus notifikasi" title="Hapus" onClick={remove}><Trash2 className="size-4" /></button>
        </div>
      )}
    </li>
  )
}

export function NotificationBell({ ownerId, allHref }: { ownerId: string; allHref?: string }) {
  const notices = useDb().notices.filter((n) => n.userId === ownerId)
  const unread = notices.filter((n) => !n.read)
  const run = useAction()
  return (
    <Dropdown
      width="w-[22rem]"
      className="max-sm:static"
      trigger={({ open, toggle }) => (
        <button className="icon-btn" aria-label={`Notifikasi, ${unread.length} belum dibaca`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
          <Bell className="size-4.5" />
          {unread.length > 0 && <span className="absolute top-0.5 right-0.5 min-w-4 rounded-full bg-danger-solid px-1 text-[10px] leading-4 font-bold text-white">{unread.length > 9 ? '9+' : unread.length}</span>}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <p className="font-display text-sm font-bold">Notifikasi</p>
            <button className="btn btn-ghost !h-7 !px-2 text-xs" disabled={!unread.length} onClick={() => void run(() => backend.notices.setRead(unread.map((n) => n.id), true))}>
              <CheckCheck className="size-3.5" /> Tandai semua dibaca
            </button>
          </div>
          {notices.length ? <ul className="divide-y divide-line">{notices.slice(0, 6).map((n) => <NoticeItem key={n.id} n={n} />)}</ul> : <EmptyState icon={<BellOff />} title="Belum ada notifikasi" />}
          {allHref && <Link to={allHref} onClick={close} className="link block py-2 text-center text-[13px]">Lihat semua notifikasi</Link>}
        </div>
      )}
    </Dropdown>
  )
}
