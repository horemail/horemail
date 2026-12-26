import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { backend } from '@backend'
import { AlertTriangle, Check, Plus } from 'lucide-react'
import { useActiveAddress } from '@/contexts/ActiveAddressContext'
import { useConfirm } from '@/contexts/ConfirmProvider'
import { errorMessage, useToast } from '@/contexts/ToastProvider'
import { useAction } from '@/hooks/useAction'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { addressesForUser, newAddressError } from '@/lib/address'
import { unreadByAddress } from '@/lib/mail'
import { DOMAIN } from '@/shared/config'
import type { Address } from '@/types'
import { AddressCard } from './AddressCard'
import { EmptyState, MAILBOX_COLORS, PageHeader, Spinner } from './display'
import { Field } from './form'
import { Modal } from './Modal'
import { SearchInput } from './SearchInput'
import { SlotMeter } from './SlotMeter'

export function AddressManager() {
  const d = useDb()
  const mobile = useIsMobile()
  const user = useCurrentUser()!
  const { addresses, setActive } = useActiveAddress()
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const run = useAction()
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Address | null>(null)
  const [query, setQuery] = useState('')

  const max = d.settings.maxAddresses
  const full = addresses.length >= max
  const unread = unreadByAddress(d)
  const shown = addresses.filter((a) => `${a.email} ${a.displayName}`.toLowerCase().includes(query.toLowerCase()))

  const startAdd = () => (full ? toast.warning(`Batas maksimal ${max} alamat email tercapai.`) : setAdding(true))

  useEffect(() => {
    if (!params.has('tambah')) return
    startAdd()
    setParams({}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const remove = async (a: Address) => {
    if (a.id === user.primaryAddressId) return toast.warning('Alamat utama tidak bisa dihapus. Jadikan alamat lain sebagai utama dulu.')
    const count = d.emails.filter((e) => e.addressId === a.id).length
    const ok = await confirm({
      title: 'Hapus alamat email?',
      confirmLabel: 'Hapus alamat',
      body: (
        <>
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-ink"><b>{a.displayName}</b><br />{a.email}</p>
          <p>{count} email di alamat ini ikut terhapus dan tidak bisa dikembalikan.</p>
        </>
      ),
    })
    if (ok) await run(() => backend.addresses.remove(a.id), `${a.email} dihapus.`)
  }

  return (
    <div>
      <PageHeader
        title="Alamat email"
        description={`Kelola sampai ${max} alamat dalam satu akun.`}
        actions={<button className="btn btn-primary" aria-label="Tambah alamat" disabled={full} onClick={startAdd}><Plus className="size-4" /> {mobile ? 'Tambah' : 'Tambah alamat'}</button>}
      />
      {full && (
        <p role="status" className="mb-3 flex items-start gap-2 rounded-xl bg-amber-500/14 px-3 py-2.5 text-[13px] text-warning">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          Batas maksimal tercapai: {addresses.length} dari {max} alamat terpakai. Hapus satu alamat untuk menambah yang baru.
        </p>
      )}
      <div className="panel mb-3 p-3">
        <SlotMeter addresses={addresses} max={max} onEmptyClick={startAdd} onPick={(a) => setEditing(a)} />
      </div>
      {addresses.length > 6 && <SearchInput className="mb-3 max-w-sm" value={query} onChange={setQuery} placeholder="Cari alamat atau nama" />}
      {shown.length ? (
        <ul className={mobile ? 'panel divide-y divide-line overflow-hidden' : 'grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3'}>
          {shown.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              primary={a.id === user.primaryAddressId}
              total={d.emails.filter((e) => e.addressId === a.id && e.folder === 'inbox').length}
              unread={unread.get(a.id) ?? 0}
              onOpen={() => (setActive(a.id), navigate('/app/inbox'))}
              onPrimary={() => void run(() => backend.addresses.setPrimary(a.id), `${a.email} sekarang alamat utama.`)}
              onEdit={() => setEditing(a)}
              onDelete={() => remove(a)}
            />
          ))}
        </ul>
      ) : (
        <div className="panel"><EmptyState icon={<Plus />} title="Alamat tidak ditemukan" hint="Coba kata kunci lain." /></div>
      )}
      {adding && <AddAddressModal onClose={() => setAdding(false)} userId={user.id} />}
      {editing && <EditAddressModal address={editing} primary={editing.id === user.primaryAddressId} onClose={() => setEditing(null)} />}
    </div>
  )
}

function AddAddressModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const d = useDb()
  const toast = useToast()
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const error = newAddressError(d, userId, username)
  const used = addressesForUser(d, userId).length
  const showError = !busy && (tried || username.length >= 3) ? error : ''

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (error) return toast.error(error)
    setBusy(true)
    try {
      const a = await backend.addresses.add(username, name)
      toast.success(`Alamat ${a.email} berhasil ditambahkan.`)
      if (used + 1 >= d.settings.maxAddresses) toast.warning('Batas maksimal alamat email tercapai.')
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Tambah alamat email"
      footer={
        <>
          <span className="mr-auto text-xs text-muted tabular-nums">{used}/{d.settings.maxAddresses} terpakai</span>
          <button className="btn btn-outline" onClick={onClose}>Batal</button>
          <button className="btn btn-primary" form="add-address" disabled={busy}>{busy && <Spinner />} Tambahkan</button>
        </>
      }
    >
      <form id="add-address" onSubmit={submit} noValidate className="space-y-3">
        <Field label="Username" error={showError}>
          <input className="input" data-autofocus value={username} onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[\s@]/g, ''))} autoCapitalize="none" spellCheck={false} placeholder="toko.saya" maxLength={30} />
        </Field>
        <p className="rounded-lg bg-primary-soft px-3 py-2 text-[13px]" aria-live="polite">
          <span className="text-muted">Alamat baru: </span><b className="break-all text-primary-ink">{username || 'username'}@{DOMAIN}</b>
        </p>
        <Field label="Nama tampilan" hint="Nama yang dilihat penerima. Kosongkan untuk memakai username.">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Toko Saya" maxLength={50} />
        </Field>
      </form>
    </Modal>
  )
}

function EditAddressModal({ address, primary, onClose }: { address: Address; primary: boolean; onClose: () => void }) {
  const toast = useToast()
  const [name, setName] = useState(address.displayName)
  const [color, setColor] = useState(address.color)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await backend.addresses.update(address.id, { displayName: name, color })
      toast.success('Alamat diperbarui.')
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit alamat"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Batal</button>
          <button className="btn btn-primary" form="edit-address" disabled={busy}>{busy && <Spinner />} Simpan</button>
        </>
      }
    >
      <form id="edit-address" onSubmit={submit} noValidate className="space-y-3">
        <Field label="Alamat email" hint={primary ? 'Ini alamat utama. Alamat tidak bisa diubah.' : 'Alamat tidak bisa diubah. Buat alamat baru bila perlu.'}>
          <input className="input opacity-70" value={address.email} readOnly />
        </Field>
        <Field label="Nama tampilan" error={error}>
          <input className="input" data-autofocus value={name} onChange={(e) => (setName(e.target.value), setError(''))} maxLength={50} />
        </Field>
        <fieldset>
          <legend className="mb-1 text-xs font-semibold">Warna penanda</legend>
          <div className="flex flex-wrap gap-2">
            {MAILBOX_COLORS.map((c, i) => (
              <button key={c} type="button" aria-label={`Warna ${i + 1}`} aria-pressed={color === i} onClick={() => setColor(i)} className="flex size-8 items-center justify-center rounded-lg text-white" style={{ background: c }}>
                {color === i && <Check className="size-4" />}
              </button>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
