import { useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { backend } from '@backend'
import { Check, Eye, Pencil, Trash2, UserCheck, UserX, X } from 'lucide-react'
import { DataTable, type Column } from '@/components/DataTable'
import { Avatar, Badge, Dot, MAILBOX_COLORS, PageHeader, Spinner } from '@/components/display'
import { Field } from '@/components/form'
import { Drawer, Modal } from '@/components/Modal'
import { useConfirm } from '@/contexts/ConfirmProvider'
import { useAction } from '@/hooks/useAction'
import { useDb } from '@/hooks/useDb'
import { activityLabels } from '@/lib/activity'
import { addressesForUser } from '@/lib/address'
import { mailForUser } from '@/lib/mail'
import type { User } from '@/types'
import { formatDate, formatDateTime, timeAgo } from '@/utils/format'
import { usernameError } from '@/utils/validation'
import { AddressStatusBadge, UserStatusBadge } from './shared'

export default function UsersPage() {
  const d = useDb()
  const { userId } = useParams()
  const navigate = useNavigate()
  const run = useAction()
  const confirm = useConfirm()
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') as 'active' | 'inactive' | null) ?? 'all'
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<User | null>(null)

  const emailOf = (u: User) => d.addresses.find((a) => a.id === u.primaryAddressId)?.email ?? '-'
  const countOf = (u: User) => d.addresses.filter((a) => a.userId === u.id).length
  const q = query.trim().toLowerCase()
  const rows = d.users.filter((u) => (status === 'all' || u.status === status) && (!q || [u.id, u.name, u.username, emailOf(u)].some((v) => v.toLowerCase().includes(q))))
  const detail = d.users.find((u) => u.id === userId)

  const toggle = async (u: User) => {
    const next = u.status === 'active' ? 'inactive' : 'active'
    if (next === 'inactive' && !(await confirm({ title: 'Nonaktifkan pengguna?', body: `${u.name} tidak bisa masuk sampai diaktifkan lagi.`, confirmLabel: 'Nonaktifkan' }))) return
    await run(() => backend.admin.setUserStatus(u.id, next), `${u.name} ${next === 'active' ? 'diaktifkan' : 'dinonaktifkan'}.`)
  }
  const remove = async (u: User) => {
    const ok = await confirm({
      title: 'Hapus pengguna?',
      confirmLabel: 'Hapus pengguna',
      body: <p><b className="text-ink">{u.name}</b> ({emailOf(u)}) beserta {countOf(u)} alamat dan seluruh emailnya akan dihapus.</p>,
    })
    if (!ok) return
    if ((await run(() => backend.admin.removeUser(u.id), `${u.name} dihapus.`)) && userId === u.id) navigate('/admin/users')
  }

  const actions = (u: User) => (
    <div className="flex justify-end">
      <button className="icon-btn" aria-label={`Detail ${u.name}`} title="Detail" onClick={() => navigate(`/admin/users/${u.id}`)}><Eye className="size-4" /></button>
      <button className="icon-btn" aria-label={`Edit ${u.name}`} title="Edit" onClick={() => setEditing(u)}><Pencil className="size-4" /></button>
      <button className="icon-btn" aria-label={`${u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'} ${u.name}`} title={u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'} onClick={() => toggle(u)}>
        {u.status === 'active' ? <UserX className="size-4" /> : <UserCheck className="size-4" />}
      </button>
      <button className="icon-btn hover:!text-danger" aria-label={`Hapus ${u.name}`} title="Hapus" onClick={() => remove(u)}><Trash2 className="size-4" /></button>
    </div>
  )

  const columns: Column<User>[] = [
    { key: 'id', header: 'ID', sortValue: (u) => u.id, render: (u) => <span className="text-xs text-muted tabular-nums">{u.id}</span> },
    { key: 'name', header: 'Nama', sortValue: (u) => u.name, render: (u) => <span className="flex items-center gap-2 font-semibold whitespace-nowrap"><Avatar name={u.name} color={u.color} size={26} />{u.name}</span> },
    { key: 'username', header: 'Username', sortValue: (u) => u.username, render: (u) => <span className="text-muted">@{u.username}</span>, className: 'max-xl:hidden' },
    { key: 'email', header: 'Email utama', sortValue: emailOf, render: emailOf },
    { key: 'count', header: 'Alamat', sortValue: countOf, render: (u) => <span className="tabular-nums">{countOf(u)}</span> },
    { key: 'status', header: 'Status', sortValue: (u) => u.status, render: (u) => <UserStatusBadge status={u.status} /> },
    { key: 'created', header: 'Terdaftar', sortValue: (u) => u.createdAt, render: (u) => <span className="whitespace-nowrap text-muted">{formatDate(u.createdAt)}</span> },
    { key: 'actions', header: 'Aksi', render: actions, className: 'text-right' },
  ]

  return (
    <div>
      <PageHeader title="Pengguna" description={`${d.users.length} akun`} />
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(u) => u.id}
        resetKey={`${query}|${status}`}
        initialSort={{ key: 'created', dir: 'desc' }}
        onRowClick={(u) => navigate(`/admin/users/${u.id}`)}
        toolbar={{
          query,
          onQuery: setQuery,
          placeholder: 'Cari nama, username, email, ID',
          filters: [{
            label: 'Status',
            value: status,
            options: [{ value: 'all', label: 'Semua status' }, { value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }],
            onChange: (v) => setParams(v === 'all' ? {} : { status: v }, { replace: true }),
          }],
        }}
        renderCard={(u) => (
          <span data-user={u.username} className="flex items-center gap-3">
            <Avatar name={u.name} color={u.color} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{u.name}</span>
              <span className="block truncate text-[13px] text-muted">{emailOf(u)}</span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-0.5">
              {u.status !== 'active' && <UserStatusBadge status={u.status} />}
              <span className="text-xs text-muted">{countOf(u)} alamat</span>
            </span>
          </span>
        )}
      />
      <Drawer open={!!userId} onClose={() => navigate('/admin/users')} label="Detail pengguna">
        {detail ? <UserDetail user={detail} onEdit={() => setEditing(detail)} onToggle={() => toggle(detail)} onDelete={() => remove(detail)} onClose={() => navigate('/admin/users')} /> : (
          <div className="p-5"><p className="mb-3">Pengguna tidak ditemukan.</p><button className="btn btn-primary" onClick={() => navigate('/admin/users')}>Kembali ke daftar</button></div>
        )}
      </Drawer>
      {editing && <EditUserModal user={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function UserDetail({ user, onEdit, onToggle, onDelete, onClose }: { user: User; onEdit: () => void; onToggle: () => void; onDelete: () => void; onClose: () => void }) {
  const d = useDb()
  const addresses = addressesForUser(d, user.id)
  const mail = mailForUser(d, user.id)
  const activity = d.activities.filter((a) => a.userId === user.id)
  const stats = [
    ['Inbox', mail.filter((e) => e.folder === 'inbox').length],
    ['Belum dibaca', mail.filter((e) => e.folder === 'inbox' && !e.read).length],
    ['Terkirim', mail.filter((e) => e.folder === 'sent').length],
    ['Draft', mail.filter((e) => e.folder === 'drafts').length],
    ['Berbintang', mail.filter((e) => e.starred).length],
    ['Spam', mail.filter((e) => e.folder === 'spam').length],
  ] as const

  return (
    <div>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface px-4 py-3">
        <Avatar name={user.name} color={user.color} size={40} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-bold">{user.name}</h2>
          <p className="truncate text-xs text-muted">@{user.username} · {user.id}</p>
        </div>
        <button className="icon-btn" aria-label="Tutup detail" onClick={onClose}><X className="size-4.5" /></button>
      </header>
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-3 gap-2 max-[359px]:[&_svg]:hidden max-md:[&>button]:!px-2 md:flex md:flex-wrap">
          <button className="btn btn-outline" onClick={onEdit}><Pencil className="size-4" /> Edit</button>
          <button className="btn btn-outline" onClick={onToggle}>{user.status === 'active' ? <><UserX className="size-4" /> Nonaktifkan</> : <><UserCheck className="size-4" /> Aktifkan</>}</button>
          <button className="btn btn-outline text-danger" onClick={onDelete}><Trash2 className="size-4" /> Hapus</button>
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[13px]">
          <div><dt className="text-xs text-muted">Status akun</dt><dd><UserStatusBadge status={user.status} /></dd></div>
          <div><dt className="text-xs text-muted">Tanggal registrasi</dt><dd>{formatDate(user.createdAt)}</dd></div>
          <div><dt className="text-xs text-muted">Terakhir aktif</dt><dd>{timeAgo(user.lastActiveAt)}</dd></div>
          <div><dt className="text-xs text-muted">Password diubah</dt><dd>{formatDate(user.passwordChangedAt)}</dd></div>
        </dl>
        <section>
          <h3 className="mb-1.5 text-sm font-bold">Statistik email</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-lg bg-surface-2 px-2 py-1.5">
                <p className="font-display text-lg leading-6 font-extrabold tabular-nums">{value}</p>
                <p className="text-[11px] text-muted">{label}</p>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h3 className="mb-1.5 text-sm font-bold">Alamat email ({addresses.length})</h3>
          <ul className="divide-y divide-line rounded-lg border border-line">
            {addresses.map((a) => (
              <li key={a.id} className="flex items-center gap-2 px-2.5 py-1.5">
                <Dot color={a.color} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px]">{a.email}</span><span className="block truncate text-[11px] text-muted">{a.displayName}</span></span>
                {a.id === user.primaryAddressId && <Badge tone="primary">Utama</Badge>}
                <AddressStatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="mb-1.5 text-sm font-bold">Aktivitas terakhir</h3>
          {activity.length ? (
            <ol className="space-y-2">
              {activity.slice(0, 10).map((a) => (
                <li key={a.id} className="border-l-2 border-line pl-2.5 text-[13px]">
                  <p><b>{activityLabels[a.type]}</b> <span className="text-muted">{a.description}</span></p>
                  <time className="text-[11px] text-muted">{formatDateTime(a.at)}</time>
                </li>
              ))}
            </ol>
          ) : <p className="text-[13px] text-muted">Belum ada aktivitas tercatat.</p>}
        </section>
      </div>
    </div>
  )
}

function EditUserModal({ user, onClose }: { user: User; onClose: () => void }) {
  const run = useAction()
  const [name, setName] = useState(user.name)
  const [username, setUsername] = useState(user.username)
  const [color, setColor] = useState(user.color)
  const [busy, setBusy] = useState(false)
  const errors = { name: name.trim().length < 2 ? 'Nama wajib diisi.' : '', username: usernameError(username) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (errors.name || errors.username) return
    setBusy(true)
    if (await run(() => backend.admin.updateUser(user.id, { name: name.trim(), username, color }), 'Data pengguna disimpan.')) onClose()
    else setBusy(false)
  }

  return (
    <Modal open onClose={onClose} title="Edit pengguna" footer={<><button className="btn btn-outline" onClick={onClose}>Batal</button><button className="btn btn-primary" form="edit-user" disabled={busy}>{busy && <Spinner />} Simpan</button></>}>
      <form id="edit-user" onSubmit={submit} noValidate className="space-y-3">
        <Field label="Nama lengkap" error={errors.name}><input className="input" data-autofocus value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Username" error={errors.username}><input className="input" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} autoCapitalize="none" /></Field>
        <fieldset>
          <legend className="mb-1 text-xs font-semibold">Warna profil</legend>
          <div className="flex flex-wrap gap-1.5">
            {MAILBOX_COLORS.map((c, i) => (
              <button key={c} type="button" aria-label={`Warna ${i + 1}`} aria-pressed={color === i} onClick={() => setColor(i)} className="flex size-7 items-center justify-center rounded-full text-white" style={{ background: c }}>{color === i && <Check className="size-3.5" />}</button>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
