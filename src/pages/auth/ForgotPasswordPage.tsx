import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { backend } from '@backend'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { Field } from '@/components/form'
import { Spinner } from '@/components/display'
import { AuthHeading } from '@/layouts/AuthLayout'
import { errorMessage } from '@/utils/errors'
import { isEmail } from '@/utils/validation'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<{ previewLink?: string } | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return setError('Masukkan alamat email yang valid.')
    setError('')
    setBusy(true)
    try {
      setSent(await backend.auth.requestReset(email))
    } catch (err) {
      setError(errorMessage(err))
    }
    setBusy(false)
  }

  return (
    <>
      {sent ? (
        <div className="anim-page">
          <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary-ink"><MailCheck /></span>
          <AuthHeading title="Cek email pemulihanmu">Jika {email} terdaftar dan punya email pemulihan, link reset dikirim ke sana. Link berlaku sebentar dan hanya sekali pakai.</AuthHeading>
          {sent.previewLink && <Link to={sent.previewLink} className="btn btn-primary !h-10 w-full">Buka link reset (pratinjau)</Link>}
          <button className="btn btn-ghost mt-2 w-full" onClick={() => setSent(null)}>Coba alamat lain</button>
        </div>
      ) : (
        <>
          <AuthHeading title="Lupa password?">Masukkan alamat horemail kamu. Link reset dikirim ke email pemulihan yang kamu daftarkan.</AuthHeading>
          <form onSubmit={submit} noValidate className="space-y-3">
            <Field label="Alamat email" error={error}>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@horemail.com" />
            </Field>
            <button className="btn btn-primary !h-10 w-full" disabled={busy}>{busy && <Spinner />}{busy ? 'Mengirim…' : 'Kirim link pemulihan'}</button>
          </form>
        </>
      )}
      <p className="mt-4 text-center text-[13px]"><Link to="/login" className="link inline-flex items-center gap-1"><ArrowLeft className="size-3.5" /> Kembali ke Login</Link></p>
    </>
  )
}
