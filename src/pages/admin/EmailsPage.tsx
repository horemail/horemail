import { useMemo, useState } from 'react'
import { Eye } from 'lucide-react'
import { DataTable, type Column } from '@/components/DataTable'
import { Badge, PageHeader } from '@/components/display'
import { Modal } from '@/components/Modal'
import { useDb } from '@/hooks/useDb'
import type { Email, Folder } from '@/types'
import { formatDateTime, formatShort } from '@/utils/format'

const FOLDERS: Record<Folder, string> = { inbox: 'Inbox', sent: 'Sent', drafts: 'Draft', archive: 'Archive', spam: 'Spam', trash: 'Trash' }

export default function EmailsPage() {
  const d = useDb()
  const [query, setQuery] = useState('')
  const [folder, setFolder] = useState<'all' | Folder>('all')
  const [read, setRead] = useState<'all' | 'read' | 'unread'>('all')
  const [detailId, setDetailId] = useState('')

  const owners = useMemo(() => new Map(d.addresses.map((a) => [a.id, a.email])), [d.addresses])
  const owner = (e: Email) => owners.get(e.addressId) ?? '-'
  const q = query.trim().toLowerCase()
  // Hanya metadata yang dicari; isi email bukan urusan admin.
  const searched = q ? d.emails.filter((e) => [e.id, e.subject, e.fromName, e.fromEmail, owner(e), ...e.to].some((v) => v.toLowerCase().includes(q))) : d.emails
  const rows = searched.filter((e) => (folder === 'all' || e.folder === folder) && (read === 'all' || e.read === (read === 'read')))
  const detail = d.emails.find((e) => e.id === detailId)

  const status = (e: Email) => (
    <span className="inline-flex gap-1">
      <Badge tone={e.folder === 'spam' || e.folder === 'trash' ? 'danger' : 'neutral'}>{FOLDERS[e.folder]}</Badge>
      {!e.read && <Badge tone="primary">Baru</Badge>}
    </span>
  )
  const view = (e: Email) => <button className="icon-btn" aria-label={`Detail email ${e.id}`} title="Detail" onClick={() => setDetailId(e.id)}><Eye className="size-4" /></button>

  const columns: Column<Email>[] = [
    { key: 'id', header: 'ID', sortValue: (e) => e.id, render: (e) => <span className="text-xs text-muted tabular-nums">{e.id}</span>, className: 'max-xl:hidden' },
    { key: 'from', header: 'Pengirim', sortValue: (e) => e.fromName, render: (e) => <span className="block max-w-36 truncate" title={e.fromEmail}>{e.fromName}</span> },
    { key: 'to', header: 'Penerima', sortValue: (e) => e.to[0] ?? '', render: (e) => <span className="block max-w-40 truncate">{e.to.join(', ') || '-'}</span>, className: 'max-lg:hidden' },
    { key: 'subject', header: 'Subjek', sortValue: (e) => e.subject, render: (e) => <span className="block max-w-64 truncate font-semibold">{e.subject || '(tanpa subjek)'}</span> },
    { key: 'date', header: 'Tanggal', sortValue: (e) => e.date, render: (e) => <span className="whitespace-nowrap text-muted">{formatDateTime(e.date)}</span> },
    { key: 'status', header: 'Status', sortValue: (e) => e.folder, render: status },
    { key: 'owner', header: 'Alamat pemilik', sortValue: owner, render: (e) => <span className="block max-w-44 truncate" title={owner(e)}>{owner(e)}</span>, className: 'max-xl:hidden' },
    { key: 'actions', header: 'Aksi', render: view, className: 'text-right' },
  ]

  return (
    <div>
      <PageHeader title="Data email" description={`${d.emails.length} email tersimpan. Admin hanya melihat metadata.`} />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(e) => e.id}
        resetKey={`${query}|${folder}|${read}`}
        initialSort={{ key: 'date', dir: 'desc' }}
        onRowClick={(e) => setDetailId(e.id)}
        toolbar={{
          query,
          onQuery: setQuery,
          placeholder: 'Cari subjek atau alamat',
          filters: [
            { label: 'Folder', value: folder, options: [{ value: 'all', label: 'Semua folder' }, ...(Object.keys(FOLDERS) as Folder[]).map((f) => ({ value: f, label: FOLDERS[f] }))], onChange: (v) => setFolder(v as typeof folder) },
            { label: 'Status baca', value: read, options: [{ value: 'all', label: 'Semua status' }, { value: 'unread', label: 'Belum dibaca' }, { value: 'read', label: 'Sudah dibaca' }], onChange: (v) => setRead(v as typeof read) },
          ],
        }}
        renderCard={(e) => (
          <span className="block">
            <span className="flex items-baseline gap-2">
              <span className="min-w-0 flex-1 truncate text-sm font-bold">{e.subject || '(tanpa subjek)'}</span>
              <span className="shrink-0 text-xs text-muted">{formatShort(e.date)}</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-[13px] text-muted">{e.fromName} ke {e.to.join(', ') || '-'}</span>
              {e.folder !== 'inbox' && status(e)}
            </span>
          </span>
        )}
      />
      <Modal open={!!detail} onClose={() => setDetailId('')} title="Detail email" wide>
        {detail && (
          <div className="space-y-3 text-[13px]">
            <h3 className="text-lg font-extrabold break-words">{detail.subject || '(tanpa subjek)'}</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-surface-2 p-3 break-all">
              <dt className="text-muted">ID</dt><dd>{detail.id}</dd>
              <dt className="text-muted">Pengirim</dt><dd>{detail.fromName} &lt;{detail.fromEmail}&gt;</dd>
              <dt className="text-muted">Penerima</dt><dd>{detail.to.join(', ') || '-'}</dd>
              <dt className="text-muted">Tanggal</dt><dd>{formatDateTime(detail.date)}</dd>
              <dt className="text-muted">Status</dt><dd>{status(detail)}</dd>
              <dt className="text-muted">Pemilik</dt><dd>{owner(detail)}</dd>
            </dl>
            <p className="text-muted">{detail.attachments.length} lampiran. Isi email dan lampiran tidak ditampilkan kepada admin.</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
