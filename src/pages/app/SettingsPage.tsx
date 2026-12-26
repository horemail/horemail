import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { backend } from '@backend'
import { Check, Download, LogOut, Monitor, RotateCcw, ShieldCheck, ShieldAlert, Smartphone, Trash2 } from 'lucide-react'
import { Accordion, Avatar, Badge, MAILBOX_COLORS, PageHeader, Spinner } from '@/components/display'
import { Field, PasswordInput, PasswordStrength, Segmented, Switch } from '@/components/form'
import { PreviewSwitch } from '@/components/PreviewSwitch'
import { ThemeChoice } from '@/components/ThemeSwitcher'
import { useActiveAddress } from '@/contexts/ActiveAddressContext'
import { useConfirm } from '@/contexts/ConfirmProvider'
import { usePreview } from '@/contexts/PreviewContext'
import { useToast } from '@/contexts/ToastProvider'
import { useAction } from '@/hooks/useAction'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useDb } from '@/hooks/useDb'
import { mailForUser } from '@/lib/mail'
import { DOMAIN } from '@/shared/config'
import type { User, UserPrefs } from '@/types'
import { cx, formatDate, timeAgo } from '@/utils/format'
import { passwordError, recoveryEmailError, usernameError } from '@/utils/validation'

const TABS = [
  { id: 'account', label: 'Akun' },
  { id: 'security', label: 'Keamanan' },
  { id: 'appearance', label: 'Tampilan' },
  { id: 'email', label: 'Email' },
  { id: 'privacy', label: 'Privasi' },
]

export default function SettingsPage() {
  const user = useCurrentUser()!
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'account'

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const i = TABS.findIndex((t) => t.id === tab)
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length]!
    setParams({ tab: next.id }, { replace: true })
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Pengaturan" />
      <div role="tablist" aria-label="Kategori pengaturan" onKeyDown={onKey} className="mb-3 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            aria-selected={tab === t.id}
            aria-controls="tab-panel"
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
            className={cx('-mb-px h-10 shrink-0 border-b-2 px-3 text-[13px] font-bold max-md:flex-auto max-md:px-1 md:h-9', tab === t.id ? 'border-primary text-primary-ink' : 'border-transparent text-muted hover:text-ink')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab} className="anim-page space-y-3">
        {tab === 'account' && <Account user={user} />}
        {tab === 'security' && <Security user={user} />}
        {tab === 'appearance' && <Appearance />}
        {tab === 'email' && <EmailPrefs user={user} />}
        {tab === 'privacy' && <Privacy user={user} />}
      </div>
    </div>
  )
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="panel p-4">
    <h2 className="text-sm font-bold">{title}</h2>
    {hint && <p className="text-xs text-muted">{hint}</p>}
    <div className="mt-3">{children}</div>
  </section>
)

function useLogout() {
  const run = useAction()
  const navigate = useNavigate()
  return async () => {
    if (await run(() => backend.auth.logout(), 'Kamu sudah keluar.')) navigate('/login', { replace: true })
  }
}

function Account({ user }: { user: User }) {
  const run = useAction()
  const logout = useLogout()
  const { addresses } = useActiveAddress()
  const [name, setName] = useState(user.name)
  const [username, setUsername] = useState(user.username)
  const [color, setColor] = useState(user.color)
  const [primary, setPrimary] = useState(user.primaryAddressId)
  const [busy, setBusy] = useState(false)
  const errors = { name: name.trim().length < 2 ? 'Nama wajib diisi.' : '', username: usernameError(username) }
  const changed = name !== user.name || username !== user.username || color !== user.color || primary !== user.primaryAddressId

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (errors.name || errors.username) return
    setBusy(true)
    await run(async () => {
      await backend.account.updateProfile({ name: name.trim(), username, color })
      if (primary !== user.primaryAddressId) await backend.addresses.setPrimary(primary)
    }, 'Pengaturan berhasil disimpan.')
    setBusy(false)
  }

  return (
    <>
    <Section title="Informasi akun" hint={`Terdaftar ${formatDate(user.createdAt)}`}>
      <form onSubmit={save} noValidate className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name={name} color={color} size={56} />
          <fieldset>
            <legend className="mb-1 text-xs font-semibold">Warna profil</legend>
            <div className="flex flex-wrap gap-1.5">
              {MAILBOX_COLORS.map((c, i) => (
                <button key={c} type="button" aria-label={`Warna profil ${i + 1}`} aria-pressed={color === i} onClick={() => setColor(i)} className="flex size-7 items-center justify-center rounded-full text-white" style={{ background: c }}>
                  {color === i && <Check className="size-3.5" />}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama" error={errors.name}><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Username" error={errors.username}><input className="input" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} autoCapitalize="none" /></Field>
        </div>
        <Field label="Email utama">
          <select className="input" value={primary} onChange={(e) => setPrimary(e.target.value)}>
            {addresses.filter((a) => a.status === 'active').map((a) => <option key={a.id} value={a.id}>{a.email}</option>)}
          </select>
        </Field>
        <button className="btn btn-primary max-md:w-full" disabled={busy || !changed}>{busy && <Spinner />} Simpan perubahan</button>
      </form>
    </Section>
    <div className="space-y-2 md:hidden">
      <PreviewSwitch to="/admin" label="Buka Admin Panel" className="w-full justify-center" />
      <button className="btn btn-outline w-full text-danger" onClick={logout}><LogOut className="size-4" /> Logout</button>
    </div>
    </>
  )
}

function Security({ user }: { user: User }) {
  const run = useAction()
  const logout = useLogout()
  const confirm = useConfirm()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)

  const age = (Date.now() - +new Date(user.passwordChangedAt)) / 86400000
  const checks = [
    { ok: age < 90, label: age < 90 ? 'Password diperbarui dalam 90 hari terakhir' : 'Password sudah lama tidak diganti' },
    { ok: user.sessions.length <= 1, label: user.sessions.length <= 1 ? 'Hanya perangkat ini yang masuk' : `${user.sessions.length - 1} perangkat lain masih masuk` },
    { ok: !!user.recoveryEmail, label: user.recoveryEmail ? 'Email pemulihan sudah diisi' : 'Belum ada email pemulihan' },
  ]
  const good = checks.every((c) => c.ok)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!current || passwordError(next) || next !== again) return
    setBusy(true)
    if (await run(() => backend.auth.changePassword(current, next), 'Password berhasil diperbarui.')) {
      setCurrent(''); setNext(''); setAgain(''); setTried(false)
    }
    setBusy(false)
  }

  const end = async (id: string, device: string) => {
    if (!(await confirm({ title: 'Akhiri sesi?', body: `${device} akan dikeluarkan dari akunmu.`, confirmLabel: 'Akhiri sesi' }))) return
    await run(() => backend.auth.endSession(id), 'Sesi diakhiri.')
  }

  return (
    <>
      <Section title="Status keamanan">
        <p className={cx('mb-2 flex items-center gap-2 text-sm font-bold', good ? 'text-success' : 'text-warning')}>
          {good ? <ShieldCheck className="size-5" /> : <ShieldAlert className="size-5" />}
          {good ? 'Akun aman' : 'Perlu perhatian'}
        </p>
        <ul className="space-y-1 text-[13px] text-muted">
          {checks.map((c) => <li key={c.label}>{c.ok ? '✓' : '!'} {c.label}</li>)}
        </ul>
      </Section>
      <RecoveryEmail user={user} />
      <Section title="Ubah password">
        <form onSubmit={save} noValidate className="max-w-sm space-y-3">
          <Field label="Password saat ini" error={tried && !current ? 'Wajib diisi.' : ''}><PasswordInput autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
          <div>
            <Field label="Password baru" error={tried ? passwordError(next) : ''}><PasswordInput autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
            <PasswordStrength value={next} />
          </div>
          <Field label="Konfirmasi password baru" error={(tried || again) && next !== again ? 'Konfirmasi password belum sama.' : ''}><PasswordInput autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} /></Field>
          <button className="btn btn-primary" disabled={busy}>{busy && <Spinner />} Ubah password</button>
        </form>
      </Section>
      <Section title="Sesi login" hint="Perangkat yang sedang masuk ke akunmu.">
        <ul className="divide-y divide-line">
          {user.sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2">
              {/Android|iPad/.test(s.device) ? <Smartphone className="size-4.5 text-muted" /> : <Monitor className="size-4.5 text-muted" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">{s.device}</span>
                <span className="block text-xs text-muted">{s.location}, {s.current ? 'sedang aktif' : timeAgo(s.lastSeen)}</span>
              </span>
              {s.current ? <Badge tone="success">Sesi ini</Badge> : <button className="btn btn-outline text-xs" onClick={() => end(s.id, s.device)}>Akhiri</button>}
            </li>
          ))}
        </ul>
        <button className="btn btn-outline mt-3 text-danger" onClick={logout}><LogOut className="size-4" /> Logout</button>
      </Section>
    </>
  )
}

function RecoveryEmail({ user }: { user: User }) {
  const run = useAction()
  const saved = user.recoveryEmail ?? ''
  const [email, setEmail] = useState(saved)
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const changed = email.trim().toLowerCase() !== saved
  const error = recoveryEmailError(email)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (error || !password) return
    setBusy(true)
    const value = email.trim().toLowerCase()
    if (await run(() => backend.account.setRecoveryEmail(value, password), value ? 'Email pemulihan disimpan.' : 'Email pemulihan dihapus.')) {
      setEmail(value)
      setPassword('')
      setTried(false)
    }
    setBusy(false)
  }

  return (
    <Section title="Email pemulihan" hint={`Alamat di luar ${DOMAIN} untuk menerima link reset password. Opsional.`}>
      <form onSubmit={save} noValidate className="max-w-sm space-y-3">
        {saved && !user.recoveryVerified && <Badge tone="warning">Belum diverifikasi</Badge>}
        <Field label="Email pemulihan" error={tried || email.includes('@') ? error : ''}>
          <input className="input" type="email" autoCapitalize="none" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {changed && (
          <Field label="Password akunmu" error={tried && !password ? 'Wajib diisi.' : ''} hint="Diminta agar orang lain tidak bisa mengganti email pemulihanmu.">
            <PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        )}
        <button className="btn btn-primary" disabled={busy || !changed}>{busy && <Spinner />} Simpan email pemulihan</button>
      </form>
    </Section>
  )
}

function Appearance() {
  return (
    <Section title="Tema" hint="Berlaku di seluruh aplikasi dan tersimpan di browser ini.">
      <ThemeChoice />
    </Section>
  )
}

function EmailPrefs({ user }: { user: User }) {
  const run = useAction()
  const [signature, setSignature] = useState(user.prefs.signature)
  const p = user.prefs
  const set = (patch: Partial<UserPrefs>) => void run(() => backend.account.updatePrefs(patch), 'Pengaturan berhasil disimpan.')
  return (
    <>
      <Section title="Tampilan Inbox">
        <Segmented label="Kerapatan" value={p.density} onChange={(density) => set({ density })} options={[{ value: 'compact', label: 'Compact' }, { value: 'comfortable', label: 'Comfortable' }]} />
        <div className="mt-2 divide-y divide-line">
          <Switch label="Panel pratinjau" hint="Daftar dan isi email berdampingan di layar lebar." checked={p.previewPane} onChange={(previewPane) => set({ previewPane })} />
          <Switch label="Cuplikan isi email" checked={p.showSnippet} onChange={(showSnippet) => set({ showSnippet })} />
          <Switch label="Tandai dibaca saat dibuka" checked={p.markReadOnOpen} onChange={(markReadOnOpen) => set({ markReadOnOpen })} />
          <Switch label="Konfirmasi sebelum menghapus" hint="Tanya dulu sebelum memindahkan email ke Trash." checked={p.confirmDelete} onChange={(confirmDelete) => set({ confirmDelete })} />
        </div>
        <p className="mt-3 mb-1 text-xs font-semibold">Urutan bawaan</p>
        <Segmented label="Urutan bawaan" value={p.defaultSort} onChange={(defaultSort) => set({ defaultSort })} options={[{ value: 'newest', label: 'Terbaru' }, { value: 'oldest', label: 'Terlama' }]} />
      </Section>
      <Section title="Notifikasi">
        <div className="divide-y divide-line">
          <Switch label="Email baru" checked={p.notifyNewMail} onChange={(notifyNewMail) => set({ notifyNewMail })} />
          <Switch label="Aktivitas akun" hint="Alamat ditambah atau dihapus, password, dan keamanan." checked={p.notifyAccount} onChange={(notifyAccount) => set({ notifyAccount })} />
        </div>
      </Section>
      <Section title="Tanda tangan" hint="Otomatis ditambahkan pada email baru.">
        <textarea className="input" rows={3} aria-label="Tanda tangan" value={signature} onChange={(e) => setSignature(e.target.value)} />
        <button className="btn btn-primary mt-2" disabled={signature === p.signature} onClick={() => set({ signature })}>Simpan tanda tangan</button>
      </Section>
    </>
  )
}

function Privacy({ user }: { user: User }) {
  const d = useDb()
  const toast = useToast()
  const run = useAction()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const { addresses } = useActiveAddress()
  const preview = usePreview()
  const mail = mailForUser(d, user.id)
  const junk = mail.filter((e) => e.folder === 'spam' || e.folder === 'trash').length

  const exportData = async () => {
    const json = JSON.stringify({ user, addresses, emails: mail }, null, 2)
    // Bingkai pratinjau memblokir unduhan, jadi data disalin ke clipboard.
    if (preview) {
      try {
        await navigator.clipboard.writeText(json)
        toast.success('Data akun (JSON) disalin ke clipboard.')
      } catch {
        toast.error('Browser menolak akses clipboard.')
      }
      return
    }
    const blob = new Blob([json], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `horemail-${user.username}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    toast.success('Data akun diekspor.')
  }
  const clearJunk = async () => {
    if (!(await confirm({ title: 'Kosongkan Spam dan Trash?', body: `${junk} email akan dihapus permanen.`, confirmLabel: 'Kosongkan' }))) return
    await run(() => backend.account.clearTrashAndSpam(), 'Spam dan Trash dikosongkan.')
  }
  const reset = async () => {
    if (!(await confirm({ title: 'Reset data contoh?', body: 'Semua akun, alamat, email, dan pengaturan contoh kembali ke kondisi awal. Kamu akan keluar.', confirmLabel: 'Reset data' }))) return
    if (await run(() => backend.preview!.reset(), 'Data contoh dikembalikan ke awal.')) navigate('/login')
  }

  return (
    <>
      {backend.preview && (
        <Section title="Informasi privasi">
          <Accordion
            items={[
              { title: 'Di mana data pratinjau disimpan?', body: 'Di localStorage browser ini saja. Ini data contoh, bukan akun sungguhan.' },
              { title: 'Apakah email benar-benar dikirim?', body: 'Tidak di pratinjau. Bila penerima adalah alamat contoh, salinannya muncul di Inbox alamat itu.' },
              { title: 'Bagaimana dengan password?', body: 'Pratinjau tidak menyimpan password. Jangan masukkan password aslimu di sini.' },
            ]}
          />
        </Section>
      )}
      <Section title="Data saya" hint="Email dihapus otomatis 7 hari setelah diterima atau dikirim. Ekspor bila perlu disimpan.">
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-outline" onClick={exportData}><Download className="size-4" /> {preview ? 'Salin data saya' : 'Ekspor data saya'}</button>
          <button className="btn btn-outline" disabled={!junk} onClick={clearJunk}><Trash2 className="size-4" /> Kosongkan Spam dan Trash</button>
          {backend.preview && <button className="btn btn-outline text-danger" onClick={reset}><RotateCcw className="size-4" /> Reset data contoh</button>}
        </div>
      </Section>
    </>
  )
}
