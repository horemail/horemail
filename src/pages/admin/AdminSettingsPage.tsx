import { useState, type FormEvent, type ReactNode } from 'react'
import { AtSign, Mail, RotateCcw, Sparkles } from 'lucide-react'
import { backend } from '@backend'
import { AddressLimitForm } from '@/components/AddressLimitForm'
import { PageHeader } from '@/components/display'
import { Field, Segmented, Switch } from '@/components/form'
import { ThemeChoice } from '@/components/ThemeSwitcher'
import { useConfirm } from '@/contexts/ConfirmProvider'
import { useToast } from '@/contexts/ToastProvider'
import { useAction } from '@/hooks/useAction'
import { useDb } from '@/hooks/useDb'
import { DOMAIN, MAX_ATTACHMENT_MB } from '@/shared/config'
import type { PlatformSettings } from '@/types'

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="panel p-4">
    <h2 className="text-sm font-bold">{title}</h2>
    {hint && <p className="text-xs text-muted">{hint}</p>}
    <div className="mt-3">{children}</div>
  </section>
)

export default function AdminSettingsPage() {
  const d = useDb()
  // key: formulir diisi ulang saat pengaturan tersimpan berubah.
  return <Settings key={`${d.settings.platformName}-${d.settings.description}-${d.settings.maxAttachmentMb}`} />
}

function Settings() {
  const d = useDb()
  const s = d.settings
  const toast = useToast()
  const run = useAction()
  const confirm = useConfirm()
  const [name, setName] = useState(s.platformName)
  const [description, setDescription] = useState(s.description)
  const [attach, setAttach] = useState(String(s.maxAttachmentMb))

  const save = (patch: Partial<PlatformSettings>, log: string) => void run(() => backend.admin.updateSettings(patch, log), 'Pengaturan berhasil disimpan.')
  const general = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return toast.error('Nama platform wajib diisi.')
    save({ platformName: name.trim(), description: description.trim() }, 'Mengubah pengaturan umum platform')
  }
  const saveAttach = () => {
    const mb = Number(attach)
    if (!Number.isInteger(mb) || mb < 1 || mb > MAX_ATTACHMENT_MB) return toast.error(`Isi angka 1 sampai ${MAX_ATTACHMENT_MB}.`)
    save({ maxAttachmentMb: mb }, `Batas lampiran menjadi ${mb} MB`)
  }
  const reset = async () => {
    if (!(await confirm({ title: 'Reset data contoh?', body: 'Pengguna, alamat, email, log, notifikasi, dan pengaturan contoh kembali ke kondisi awal.', confirmLabel: 'Reset data' }))) return
    await run(() => backend.preview!.reset(), 'Data contoh dikembalikan ke awal.')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <PageHeader title="Pengaturan admin" />
      <Section title="Umum">
        <form onSubmit={general} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama platform"><input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} /></Field>
            <Field label="Versi"><input className="input opacity-70" value={s.version} readOnly /></Field>
          </div>
          <Field label="Deskripsi platform"><textarea className="input" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} /></Field>
          <button className="btn btn-primary" disabled={name === s.platformName && description === s.description}>Simpan</button>
        </form>
        <p className="mt-4 mb-1 text-xs font-semibold">Logo</p>
        <Segmented
          label="Logo"
          value={s.logo}
          onChange={(logo) => save({ logo }, 'Mengganti logo platform')}
          options={[{ value: 'envelope', label: 'Amplop', icon: <Mail className="size-4" /> }, { value: 'spark', label: 'Kilau', icon: <Sparkles className="size-4" /> }, { value: 'at', label: 'At', icon: <AtSign className="size-4" /> }]}
        />
      </Section>
      <Section title="Email" hint="Langsung berlaku di area pengguna.">
        <AddressLimitForm />
        <p className="mt-4 border-t border-line pt-3 text-[13px]"><span className="font-semibold">Domain email:</span> @{DOMAIN}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <label htmlFor="attach" className="text-[13px] font-semibold">Batas total lampiran (MB)</label>
          <input id="attach" className="input !w-20" type="number" min={1} max={MAX_ATTACHMENT_MB} value={attach} onChange={(e) => setAttach(e.target.value)} />
          <button className="btn btn-outline" disabled={Number(attach) === s.maxAttachmentMb} onClick={saveAttach}>Simpan</button>
        </div>
        <div className="mt-1">
          <Switch label="Izinkan penerima di luar platform" hint="Bila mati, pengguna hanya bisa mengirim ke alamat yang ada di platform." checked={s.allowExternalRecipients} onChange={(v) => save({ allowExternalRecipients: v }, `${v ? 'Mengizinkan' : 'Membatasi'} penerima luar platform`)} />
        </div>
      </Section>
      <Section title="Tampilan"><ThemeChoice /></Section>
      <Section title="Notifikasi admin">
        <div className="divide-y divide-line">
          <Switch label="Pengguna baru mendaftar" checked={s.adminNotifyNewUser} onChange={(v) => save({ adminNotifyNewUser: v }, 'Mengubah notifikasi pengguna baru')} />
          <Switch label="Pengguna mencapai batas alamat" checked={s.adminNotifyLimit} onChange={(v) => save({ adminNotifyLimit: v }, 'Mengubah notifikasi batas alamat')} />
        </div>
      </Section>
      {backend.preview && (
        <Section title="Data contoh (khusus pratinjau)">
          <button className="btn btn-danger" onClick={reset}><RotateCcw className="size-4" /> Reset data contoh</button>
        </Section>
      )}
    </div>
  )
}
