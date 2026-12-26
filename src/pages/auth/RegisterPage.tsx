import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { backend } from '@backend'
import { Field, PasswordInput, PasswordStrength } from '@/components/form'
import { Spinner } from '@/components/display'
import { Modal } from '@/components/Modal'
import { errorMessage, useToast } from '@/contexts/ToastProvider'
import { useDb } from '@/hooks/useDb'
import { AuthHeading } from '@/layouts/AuthLayout'
import { DOMAIN } from '@/shared/config'
import { passwordError, recoveryEmailError, usernameError } from '@/utils/validation'

export default function RegisterPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { settings } = useDb()
  const [f, setF] = useState({ name: '', username: '', recovery: '', password: '', confirm: '', agree: false })
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [terms, setTerms] = useState(false)
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }))

  const errors = {
    name: f.name.trim().length < 2 ? 'Nama lengkap wajib diisi.' : '',
    username: usernameError(f.username),
    recovery: recoveryEmailError(f.recovery),
    password: passwordError(f.password),
    confirm: f.confirm !== f.password || !f.confirm ? 'Konfirmasi password belum sama.' : '',
    agree: f.agree ? '' : 'Setujui syarat dan ketentuan untuk lanjut.',
  }
  const show = (k: keyof typeof errors) => (tried ? errors[k] : '')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return toast.error('Periksa lagi isian yang ditandai.')
    setBusy(true)
    try {
      await backend.auth.register({ name: f.name, username: f.username, password: f.password, recoveryEmail: f.recovery.trim() || undefined })
      toast.success('Akun dibuat.')
      navigate('/app', { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <>
      <AuthHeading title="Buat akun baru">Mulai dengan satu alamat, tambah sampai {settings.maxAddresses}.</AuthHeading>
      <form onSubmit={submit} noValidate className="space-y-3">
        <Field label="Nama lengkap" error={show('name')}>
          <input className="input" autoComplete="name" value={f.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label="Username" error={show('username')} hint={`Alamatmu: ${f.username || 'username'}@${DOMAIN}`}>
          <input className="input" autoComplete="username" autoCapitalize="none" spellCheck={false} value={f.username} onChange={(e) => set({ username: e.target.value.toLowerCase().replace(/\s/g, '') })} />
        </Field>
        <div>
          <Field label="Password" error={show('password')}>
            <PasswordInput autoComplete="new-password" value={f.password} onChange={(e) => set({ password: e.target.value })} />
          </Field>
          <PasswordStrength value={f.password} />
        </div>
        <Field label="Konfirmasi password" error={show('confirm') || (f.confirm && f.confirm !== f.password ? 'Konfirmasi password belum sama.' : '')}>
          <PasswordInput autoComplete="new-password" value={f.confirm} onChange={(e) => set({ confirm: e.target.value })} />
        </Field>
        <Field label="Email pemulihan (opsional)" error={show('recovery')} hint="Untuk reset password. Tanpa ini, link reset tidak bisa dikirim.">
          <input className="input" type="email" autoComplete="email" autoCapitalize="none" value={f.recovery} onChange={(e) => set({ recovery: e.target.value })} />
        </Field>
        <div className="text-[13px]">
          <div className="flex items-start gap-2">
            <input id="agree" type="checkbox" className="mt-0.5" checked={f.agree} onChange={(e) => set({ agree: e.target.checked })} />
            <span>
              <label htmlFor="agree">Saya menyetujui </label>
              <button type="button" className="link" onClick={() => setTerms(true)}>syarat dan ketentuan</button>.
            </span>
          </div>
          {show('agree') && <p className="mt-1 text-xs text-danger">{errors.agree}</p>}
        </div>
        <button className="btn btn-primary !h-10 w-full" disabled={busy}>{busy && <Spinner />}{busy ? 'Membuat akun…' : 'Daftar'}</button>
      </form>
      <p className="mt-4 text-center text-[13px] text-muted">Sudah punya akun? <Link to="/login" className="link">Masuk</Link></p>
      <Modal open={terms} onClose={() => setTerms(false)} title="Syarat dan ketentuan (draf)" footer={<button className="btn btn-primary" onClick={() => (set({ agree: true }), setTerms(false))}>Saya setuju</button>}>
        <ol className="list-decimal space-y-2 pl-4 text-[13px] text-muted">
          <li>Email masuk dan terkirim dihapus otomatis 7 hari setelah diterima atau dikirim. Simpan salinan bila penting.</li>
          <li>Dilarang mengirim spam, penipuan, malware, atau email yang melanggar hukum.</li>
          <li>Pengiriman dibatasi per akun. Akun yang menyalahgunakan layanan dapat dinonaktifkan.</li>
          <li>Jaga password-mu. Tanpa email pemulihan, akun yang lupa password tidak bisa direset lewat email.</li>
        </ol>
      </Modal>
    </>
  )
}
