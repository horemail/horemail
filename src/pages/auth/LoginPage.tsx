import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { backend } from '@backend'
import { Field, PasswordInput } from '@/components/form'
import { Spinner } from '@/components/display'
import { errorMessage, useToast } from '@/contexts/ToastProvider'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { AuthHeading } from '@/layouts/AuthLayout'
import { isEmail } from '@/utils/validation'

export default function LoginPage() {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)

  if (user && !busy) return <Navigate to="/app" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next = {
      email: !email ? 'Alamat email wajib diisi.' : !isEmail(email) ? 'Format email belum benar.' : undefined,
      password: !password ? 'Password wajib diisi.' : undefined,
    }
    setErrors(next)
    if (next.email || next.password) return
    setBusy(true)
    try {
      const u = await backend.auth.login(email, password, remember)
      toast.success(`Berhasil masuk. Halo, ${u.name.split(' ')[0]}.`)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from ?? '/app', { replace: true })
    } catch (err) {
      setErrors({ form: errorMessage(err) })
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <>
      <AuthHeading title="Masuk ke akunmu">Buka semua kotak suratmu dari satu tempat.</AuthHeading>
      <form onSubmit={submit} noValidate className="space-y-3">
        {errors.form && <p role="alert" className="anim-page rounded-lg bg-red-500/10 px-3 py-2 text-[13px] text-danger">{errors.form}</p>}
        <Field label="Alamat email" error={errors.email}>
          <input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@horemail.com" />
        </Field>
        <Field label="Password" error={errors.password}>
          <PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <div className="flex items-center justify-between gap-2 text-[13px]">
          <label className="flex items-center gap-2"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Ingat saya</label>
          <Link to="/forgot-password" className="link">Lupa password?</Link>
        </div>
        <button className="btn btn-primary !h-10 w-full" disabled={busy}>{busy && <Spinner />}{busy ? 'Memeriksa…' : 'Masuk'}</button>
      </form>
      <p className="mt-4 text-center text-[13px] text-muted">Belum punya akun? <Link to="/register" className="link">Daftar</Link></p>
      {backend.preview && (
        <div className="mt-5 rounded-xl border border-dashed border-line p-3">
          <p className="text-xs text-muted">Pratinjau dengan data contoh. Jangan pakai password aslimu.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {backend.preview.accounts.map((a) => (
              <button key={a.email} type="button" className="btn btn-outline text-xs" onClick={() => (setEmail(a.email), setPassword(a.password), setErrors({}))}>{a.label}</button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
