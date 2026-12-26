import { useState } from 'react'
import { Eye, PauseCircle, PlayCircle, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { backend } from '@backend'
import { AddressLimitForm } from '@/components/AddressLimitForm'
import { DataTable, type Column } from '@/components/DataTable'
import { Badge, Dot, PageHeader } from '@/components/display'
import { Modal } from '@/components/Modal'
import { useConfirm } from '@/contexts/ConfirmProvider'
import { useToast } from '@/contexts/ToastProvider'
import { useAction } from '@/hooks/useAction'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'
import type { Address } from '@/types'
import { formatDate, formatDateTime } from '@/utils/format'
import { AddressStatusBadge } from './shared'

export default function AdminAddressesPage() {
  const d = useDb()
  const toast = useToast()
  const run = useAction()
  const confirm = useConfirm()
  const [query, setQuery] = useState('')
  const [owner, setOwner] = useState('all')
  const [status, setStatus] = useState<'all' | Address['status']>('all')
  const [detailId, setDetailId] = useState('')
  const [limitOpen, setLimitOpen] = useState(false)
  const mobile = useIsMobile()

  const ownerOf = (a: Address) => d.users.find((u) => u.id === a.userId)!
  const isPrimary = (a: Address) => ownerOf(a)?.primaryAddressId === a.id
  const total = (a: Address) => d.emails.filter((e) => e.addressId === a.id).length
  const q = query.trim().toLowerCase()
  const rows = d.addresses.filter(
    (a) => (owner === 'all' || a.userId === owner) && (status === 'all' || a.status === status) && (!q || [a.id, a.email, a.displayName].some((v) => v.toLowerCase().includes(q))),
  )
  const detail = d.addresses.find((a) => a.id === detailId)

  const toggle = async (a: Address) => {
    const next = a.status === 'active' ? 'suspended' : 'active'
    if (next === 'suspended' && !(await confirm({ title: 'Tangguhkan alamat?', body: `${a.email} tidak bisa dipakai mengirim sampai diaktifkan lagi.`, confirmLabel: 'Tangguhkan' }))) return
    await run(() => backend.admin.setAddressStatus(a.id, next), `${a.email} ${next === 'active' ? 'diaktifkan' : 'ditangguhkan'}.`)
  }
  const remove = async (a: Address) => {
    if (isPrimary(a)) return toast.warning('Ini alamat utama pengguna. Hapus akunnya, atau minta pengguna mengganti alamat utama.')
    if (!(await confirm({ title: 'Hapus alamat?', body: `${a.email} milik ${ownerOf(a).name} dan ${total(a)} emailnya akan dihapus.`, confirmLabel: 'Hapus alamat' }))) return
    if (await run(() => backend.admin.removeAddress(a.id), `${a.email} dihapus.`)) setDetailId('')
  }

  const actions = (a: Address) => (
    <div className="flex justify-end">
      <button className="icon-btn" aria-label={`Detail ${a.email}`} title="Detail" onClick={() => setDetailId(a.id)}><Eye className="size-4" /></button>
      <button className="icon-btn" aria-label={`${a.status === 'active' ? 'Tangguhkan' : 'Aktifkan'} ${a.email}`} title={a.status === 'active' ? 'Tangguhkan' : 'Aktifkan'} onClick={() => toggle(a)}>
        {a.status === 'active' ? <PauseCircle className="size-4" /> : <PlayCircle className="size-4" />}
      </button>
      <button className="icon-btn hover:!text-danger" aria-label={`Hapus ${a.email}`} title="Hapus" onClick={() => remove(a)}><Trash2 className="size-4" /></button>
    </div>
  )

  const columns: Column<Address>[] = [
    { key: 'id', header: 'ID', sortValue: (a) => a.id, render: (a) => <span className="text-xs text-muted tabular-nums">{a.id}</span>, className: 'max-xl:hidden' },
    { key: 'email', header: 'Alamat email', sortValue: (a) => a.email, render: (a) => <span className="flex items-center gap-2 font-semibold"><Dot color={a.color} />{a.email}</span> },
    { key: 'name', header: 'Nama tampilan', sortValue: (a) => a.displayName, render: (a) => a.displayName, className: 'max-xl:hidden' },
    { key: 'owner', header: 'Pemilik', sortValue: (a) => ownerOf(a).name, render: (a) => <Link className="link whitespace-nowrap" to={`/admin/users/${a.userId}`}>{ownerOf(a).name}</Link> },
    { key: 'status', header: 'Status', sortValue: (a) => a.status, render: (a) => <AddressStatusBadge status={a.status} /> },
    { key: 'primary', header: 'Primary', sortValue: (a) => Number(isPrimary(a)), render: (a) => (isPrimary(a) ? <Badge tone="lime">Ya</Badge> : <span className="text-muted">-</span>) },
    { key: 'total', header: 'Email', sortValue: total, render: (a) => <span className="tabular-nums">{total(a)}</span> },
    { key: 'created', header: 'Dibuat', sortValue: (a) => a.createdAt, render: (a) => <span className="whitespace-nowrap text-muted">{formatDate(a.createdAt)}</span>, className: 'max-lg:hidden' },
    { key: 'actions', header: 'Aksi', render: actions, className: 'text-right' },
  ]

  return (
    <div>
      <PageHeader title="Alamat email" description={`${d.addresses.length} alamat`} />
      {mobile ? (
        <>
          <div className="panel mb-2 flex items-center justify-between gap-2 py-1.5 pr-1.5 pl-3 text-[13px]">
            <span>Batas per pengguna: <b className="tabular-nums">{d.settings.maxAddresses} alamat</b></span>
            <button className="btn btn-ghost text-primary-ink" onClick={() => setLimitOpen(true)}>Ubah</button>
          </div>
          <Modal open={limitOpen} onClose={() => setLimitOpen(false)} title="Batas alamat">
            <AddressLimitForm />
          </Modal>
        </>
      ) : (
        <div className="panel mb-3 p-3"><AddressLimitForm /></div>
      )}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(a) => a.id}
        resetKey={`${query}|${owner}|${status}`}
        initialSort={{ key: 'created', dir: 'desc' }}
        onRowClick={(a) => setDetailId(a.id)}
        toolbar={{
          query,
          onQuery: setQuery,
          placeholder: 'Cari alamat, nama, ID',
          filters: [
            { label: 'Pemilik', value: owner, options: [{ value: 'all', label: 'Semua pemilik' }, ...d.users.map((u) => ({ value: u.id, label: u.name }))], onChange: setOwner },
            { label: 'Status', value: status, options: [{ value: 'all', label: 'Semua status' }, { value: 'active', label: 'Aktif' }, { value: 'suspended', label: 'Ditangguhkan' }], onChange: (v) => setStatus(v as typeof status) },
          ],
        }}
        renderCard={(a) => (
          <span className="flex items-center gap-3">
            <Dot color={a.color} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{a.email}</span>
              <span className="block truncate text-[13px] text-muted">{ownerOf(a).name}, {total(a)} email</span>
            </span>
            {a.status !== 'active' ? <AddressStatusBadge status={a.status} /> : isPrimary(a) && <Badge tone="lime">Utama</Badge>}
          </span>
        )}
      />
      <Modal open={!!detail} onClose={() => setDetailId('')} title="Detail alamat" footer={detail && <><button className="btn btn-outline mr-auto text-danger" onClick={() => remove(detail)}>Hapus</button><button className="btn btn-outline" onClick={() => toggle(detail)}>{detail.status === 'active' ? 'Tangguhkan' : 'Aktifkan'}</button></>}>
        {detail && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
            {[
              ['ID', detail.id],
              ['Alamat', <b className="break-all">{detail.email}</b>],
              ['Nama tampilan', detail.displayName],
              ['Pemilik', <Link className="link" to={`/admin/users/${detail.userId}`}>{ownerOf(detail).name}</Link>],
              ['Alamat utama pemilik', d.addresses.find((a) => a.id === ownerOf(detail).primaryAddressId)?.email],
              ['Status', <AddressStatusBadge status={detail.status} />],
              ['Total email', total(detail)],
              ['Inbox / belum dibaca', `${d.emails.filter((e) => e.addressId === detail.id && e.folder === 'inbox').length} / ${d.emails.filter((e) => e.addressId === detail.id && e.folder === 'inbox' && !e.read).length}`],
              ['Terkirim', d.emails.filter((e) => e.addressId === detail.id && e.folder === 'sent').length],
              ['Dibuat', formatDateTime(detail.createdAt)],
            ].map(([k, v]) => (
              <div key={k as string} className="contents"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        )}
      </Modal>
    </div>
  )
}
