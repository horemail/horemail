import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { backend } from '@backend'
import { ArrowLeft } from 'lucide-react'
import { Field, PasswordInput, PasswordStrength } from '@/components/form'
import { Spinner } from '@/components/display'
import { useToast } from '@/contexts/ToastProvider'
import { AuthHeading } from '@/layouts/AuthLayout'
import { errorMessage } from '@/utils/errors'
import { passwordError } from '@/utils/validation'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const mismatch = confirm !== password || !confirm ? 'Konfirmasi password belum sama.' : ''

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (passwordError(password) || mismatch) return
    setBusy(true)
    try {
      await backend.auth.resetPassword(token, password)
      toast.success('Password berhasil diperbarui. Silakan masuk.')
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  if (!token)
    return (
      <>
        <AuthHeading title="Link tidak berlaku">Buka link reset dari email pemulihanmu, atau minta link baru.</AuthHeading>
        <Link to="/forgot-password" className="btn btn-primary !h-10 w-full">Minta link baru</Link>
      </>
    )

  return (
    <>
      <AuthHeading title="Buat password baru">Pakai password yang tidak kamu gunakan di tempat lain.</AuthHeading>
      <form onSubmit={submit} noValidate className="space-y-3">
        <div>
          <Field label="Password baru" error={tried ? passwordError(password) : ''}>
            <PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <PasswordStrength value={password} />
        </div>
        <Field label="Konfirmasi password baru" error={tried || confirm ? mismatch : ''}>
          <PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <button className="btn btn-primary !h-10 w-full" disabled={busy}>{busy && <Spinner />}{busy ? 'Menyimpan…' : 'Simpan password baru'}</button>
      </form>
      <p className="mt-4 text-center text-[13px]"><Link to="/login" className="link inline-flex items-center gap-1"><ArrowLeft className="size-3.5" /> Kembali ke Login</Link></p>
    </>
  )
}
