import { useState } from 'react'
import { BellOff, CheckCheck, Trash2 } from 'lucide-react'
import { backend } from '@backend'
import { EmptyState, PageHeader } from '@/components/display'
import { Segmented } from '@/components/form'
import { NoticeItem } from '@/components/NotificationCenter'
import { useConfirm } from '@/contexts/ConfirmProvider'
import { useAction } from '@/hooks/useAction'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'

export default function NotificationsPage() {
  const d = useDb()
  const mobile = useIsMobile()
  const user = useCurrentUser()!
  const run = useAction()
  const confirm = useConfirm()
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  const all = d.notices.filter((n) => n.userId === user.id)
  const unread = all.filter((n) => !n.read)
  const list = tab === 'all' ? all : unread

  const clear = async () => {
    if (!(await confirm({ title: 'Hapus semua notifikasi?', body: `${all.length} notifikasi akan dihapus.`, confirmLabel: 'Hapus semua' }))) return
    await run(() => backend.notices.remove(all.map((n) => n.id)), 'Notifikasi dihapus.')
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Notifikasi"
        description={`${unread.length} belum dibaca`}
        actions={
          <>
            <button className={mobile ? 'icon-btn' : 'btn btn-outline'} aria-label="Tandai semua dibaca" disabled={!unread.length} onClick={() => void run(() => backend.notices.setRead(unread.map((n) => n.id), true))}><CheckCheck className={mobile ? 'size-5' : 'size-4'} /> {!mobile && 'Tandai semua dibaca'}</button>
            <button className={mobile ? 'icon-btn' : 'btn btn-ghost'} aria-label="Hapus semua" disabled={!all.length} onClick={clear}><Trash2 className={mobile ? 'size-5' : 'size-4'} /> {!mobile && 'Hapus semua'}</button>
          </>
        }
      />
      <div className="mb-2">
        <Segmented full={mobile} label="Tampilkan" value={tab} onChange={setTab} options={[{ value: 'all', label: `Semua (${all.length})` }, { value: 'unread', label: `Belum dibaca (${unread.length})` }]} />
      </div>
      <div className="panel overflow-hidden">
        {list.length ? (
          <ul className="divide-y divide-line">{list.map((n) => <NoticeItem key={n.id} n={n} />)}</ul>
        ) : (
          <EmptyState icon={<BellOff />} title={tab === 'all' ? 'Belum ada notifikasi' : 'Semua sudah dibaca'} hint="Aktivitas akunmu akan muncul di sini." />
        )}
      </div>
    </div>
  )
}
