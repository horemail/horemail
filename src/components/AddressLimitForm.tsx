import { useEffect, useState, type FormEvent } from 'react'
import { backend } from '@backend'
import { useToast } from '@/contexts/ToastProvider'
import { useAction } from '@/hooks/useAction'
import { useDb } from '@/hooks/useDb'
import { MAX_ADDRESSES } from '@/shared/config'

/** Batas alamat per pengguna; langsung memengaruhi validasi di area pengguna. */
export function AddressLimitForm() {
  const d = useDb()
  const toast = useToast()
  const run = useAction()
  const current = d.settings.maxAddresses
  const [value, setValue] = useState(String(current))
  useEffect(() => setValue(String(current)), [current])
  const n = Number(value)
  const error = !Number.isInteger(n) || n < 1 || n > MAX_ADDRESSES ? `Isi angka 1 sampai ${MAX_ADDRESSES}.` : ''
  const over = error ? 0 : d.users.filter((u) => d.addresses.filter((a) => a.userId === u.id).length > n).length

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (error) return toast.error(error)
    void run(() => backend.admin.updateSettings({ maxAddresses: n }, `Batas alamat diubah dari ${current} menjadi ${n}`), `Batas alamat sekarang ${n}.`)
  }

  return (
    <form onSubmit={save} noValidate>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="max-addr" className="text-[13px] font-semibold max-md:w-full">Maksimal alamat per pengguna</label>
        <input id="max-addr" className="input !w-20" type="number" min={1} max={MAX_ADDRESSES} value={value} aria-invalid={!!error} onChange={(e) => setValue(e.target.value)} />
        <button className="btn btn-primary" disabled={n === current}>Simpan batas</button>
        {current !== MAX_ADDRESSES && <button type="button" className="btn btn-ghost" onClick={() => setValue(String(MAX_ADDRESSES))}>Maksimum ({MAX_ADDRESSES})</button>}
      </div>
      <p className={`mt-1 text-xs ${error ? 'text-danger' : 'text-muted'}`}>
        {error || (over ? `${over} pengguna punya lebih dari ${n} alamat. Alamat mereka tidak dihapus, hanya tidak bisa menambah.` : `Paling banyak ${MAX_ADDRESSES}.`)}
      </p>
    </form>
  )
}
