import { useRef, useState } from 'react'
import { EllipsisVertical, Paperclip, Save, Send, Trash2, X } from 'lucide-react'
import { backend } from '@backend'
import { useConfirm } from '@/contexts/ConfirmProvider'
import type { ComposeSeed } from '@/contexts/ComposeContext'
import { errorMessage, useToast } from '@/contexts/ToastProvider'
import { useAction } from '@/hooks/useAction'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { addressesForUser } from '@/lib/address'
import { composeError } from '@/lib/mail'
import { prefs } from '@/lib/prefs'
import type { Attachment, ComposeInput } from '@/types'
import { escapeHtml } from '@/utils/html'
import { formatSize } from '@/utils/format'
import { ActionSheet } from './ActionSheet'
import { Dot, Spinner } from './display'
import { Modal } from './Modal'
import { RichTextEditor } from './RichTextEditor'

export function ComposeModal({ open, seed, onClose }: { open: boolean; seed: ComposeSeed; onClose: () => void }) {
  const d = useDb()
  const user = useCurrentUser()
  const toast = useToast()
  const run = useAction()
  const confirm = useConfirm()
  const mine = user ? addressesForUser(d, user.id).filter((a) => a.status === 'active') : []

  const [form, setForm] = useState<ComposeInput>(() => {
    const active = user ? prefs.getActiveAddress(user.id) : 'all'
    const from = [seed.addressId, active, user?.primaryAddressId].find((id) => mine.some((a) => a.id === id)) ?? mine[0]?.id ?? ''
    const signature = user?.prefs.signature.trim()
    return {
      to: '', cc: '', bcc: '', subject: '', attachments: [],
      ...seed,
      addressId: from,
      body: seed.body ?? (signature ? `<p><br></p><p>${escapeHtml(signature).replace(/\n/g, '<br>')}</p>` : ''),
    }
  })
  const [showCc, setShowCc] = useState(!!(seed.cc || seed.bcc))
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [more, setMore] = useState(false)
  const mobile = useIsMobile()
  const fileInput = useRef<HTMLInputElement>(null)
  // Kunci tetap sama bila kirim diulang tanpa perubahan, agar server tidak mengirim dua kali.
  const requestId = useRef<string>(crypto.randomUUID())
  const set = (patch: Partial<ComposeInput>) => {
    requestId.current = crypto.randomUUID()
    setForm((f) => ({ ...f, ...patch }))
    setDirty(true)
    setError('')
  }

  const addFiles = (files: Attachment[]) => {
    const next = [...form.attachments, ...files]
    if (next.reduce((n, a) => n + a.size, 0) > d.settings.maxAttachmentMb * 1024 * 1024)
      return toast.warning(`Total lampiran maksimal ${d.settings.maxAttachmentMb} MB.`)
    set({ attachments: next })
  }

  const save = async (message: string) => {
    setBusy(true)
    const saved = await run(() => backend.mail.saveDraft(form))
    setBusy(false)
    if (saved) {
      toast.success(message)
      onClose()
    }
  }
  const saveDraft = () => save('Draft disimpan.')

  const discard = async () => {
    if (dirty || form.draftId) {
      const ok = await confirm({ title: 'Buang draft ini?', body: 'Isi email akan dihapus dan tidak bisa dikembalikan.', confirmLabel: 'Buang' })
      if (!ok) return
      if (form.draftId && !(await run(() => backend.mail.destroy([form.draftId!])))) return
      toast.info('Draft dibuang.')
    }
    onClose()
  }

  // Menutup jendela tidak menghilangkan tulisan: perubahan otomatis jadi draft.
  // Bila penyimpanan gagal, jendela tetap terbuka.
  const close = () => {
    if (busy) return
    if (dirty && form.addressId) return void save('Perubahan disimpan ke Drafts.')
    onClose()
  }

  const send = async () => {
    if (busy) return
    const problem = composeError(d, form)
    if (problem) {
      setError(problem)
      return toast.error(problem)
    }
    setBusy(true)
    try {
      const { notice } = await backend.mail.send({ ...form, requestId: requestId.current })
      toast.success(notice ?? 'Email masuk antrean pengiriman.')
      onClose()
    } catch (e) {
      toast.error(errorMessage(e))
    }
    setBusy(false)
  }

  const from = mine.find((a) => a.id === form.addressId)
  const pickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles([...(e.target.files ?? [])].map((f) => ({ name: f.name, size: f.size, file: f })))
    e.target.value = ''
  }
  const chips = form.attachments.length > 0 && (
    <ul className="flex flex-wrap gap-1.5">
      {form.attachments.map((a, i) => (
        <li key={`${a.name}-${i}`} className="flex max-w-full items-center gap-1.5 rounded-lg bg-surface-2 py-1 pr-1 pl-2 text-xs">
          <span className="truncate">{a.name}</span>
          <span className="shrink-0 text-muted">{formatSize(a.size)}</span>
          <button type="button" aria-label={`Hapus ${a.name}`} className="rounded p-1 text-muted hover:text-danger" onClick={() => set({ attachments: form.attachments.filter((_, j) => j !== i) })}><X className="size-3.5" /></button>
        </li>
      ))}
    </ul>
  )

  // Ponsel: layar penuh, baris tanpa kotak, aksi utama di atas agar tidak tertutup keyboard.
  if (mobile) {
    const line = 'flex min-h-12 items-center gap-2 border-b border-line px-4'
    const field = 'h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted'
    const label = 'w-14 shrink-0 text-[13px] text-muted'
    return (
      <>
        <Modal
          open={open}
          onClose={close}
          full
          title={seed.draftId ? 'Lanjutkan draft' : 'Tulis email'}
          bodyClass="flex flex-col"
          header={
            <>
              <button type="button" className="icon-btn" aria-label="Tutup" onClick={close}><X className="size-5" /></button>
              <span className="min-w-0 flex-1 truncate pl-1 font-display text-base font-bold" aria-hidden>{seed.draftId ? 'Draft' : <>Tulis<span className="max-[359px]:hidden"> email</span></>}</span>
              <button type="button" className="icon-btn" aria-label="Lampiran" onClick={() => fileInput.current?.click()}><Paperclip className="size-5" /></button>
              <button type="button" className="icon-btn" aria-label="Opsi draft" onClick={() => setMore(true)}><EllipsisVertical className="size-5" /></button>
              <button type="button" className="btn btn-primary ml-1" onClick={send} disabled={busy || !from}>{busy ? <Spinner /> : <Send className="size-4" />} Kirim</button>
            </>
          }
        >
          {error && <p role="alert" className="bg-red-500/10 px-4 py-2 text-[13px] text-danger">{error}</p>}
          {!from && <p className="px-4 py-2 text-danger">Semua alamatmu sedang ditangguhkan.</p>}
          <label className={line}>
            <span className={label}>Dari</span>
            {from && <Dot color={from.color} />}
            <select className={field} value={form.addressId} onChange={(e) => set({ addressId: e.target.value })}>
              {mine.map((a) => <option key={a.id} value={a.id}>{a.email}</option>)}
            </select>
          </label>
          <div className={line}>
            <label htmlFor="c-to" className={label}>Kepada</label>
            <input id="c-to" className={field} data-autofocus={!seed.to || undefined} value={form.to} onChange={(e) => set({ to: e.target.value })} inputMode="email" autoCapitalize="none" />
            {!showCc && <button type="button" className="btn btn-ghost !px-2 text-xs" onClick={() => setShowCc(true)}>Cc/Bcc</button>}
          </div>
          {showCc && (['cc', 'bcc'] as const).map((k) => (
            <label key={k} className={line}>
              <span className={`${label} capitalize`}>{k}</span>
              <input className={field} value={form[k]} onChange={(e) => set({ [k]: e.target.value })} inputMode="email" autoCapitalize="none" />
            </label>
          ))}
          <div className={line}>
            <input className={`${field} font-semibold`} aria-label="Subjek" placeholder="Subjek" value={form.subject} onChange={(e) => set({ subject: e.target.value })} />
          </div>
          {chips && <div className="px-4 pt-2">{chips}</div>}
          <input ref={fileInput} type="file" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={pickFiles} />
          <RichTextEditor bare initial={form.body} onChange={(body) => set({ body })} />
        </Modal>
        <ActionSheet
          open={more}
          onClose={() => setMore(false)}
          title="Draft"
          actions={[
            { label: 'Simpan draft', icon: <Save />, disabled: !from, onClick: saveDraft },
            { label: 'Buang', icon: <Trash2 />, danger: true, onClick: discard },
          ]}
        />
      </>
    )
  }

  return (
    <Modal
      open={open}
      onClose={close}
      wide
      title={seed.draftId ? 'Lanjutkan draft' : 'Tulis email'}
      footer={
        <>
          <button className="btn btn-ghost mr-auto" onClick={discard} disabled={busy}><Trash2 className="size-4" /> Buang</button>
          <button className="btn btn-outline" onClick={saveDraft} disabled={busy || !from}>Simpan draft</button>
          <button className="btn btn-primary" onClick={send} disabled={busy || !from}>{busy ? <Spinner /> : <Send className="size-4" />} Kirim</button>
        </>
      }
    >
      <div className="space-y-2" onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && send()}>
        {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-[13px] text-danger">{error}</p>}
        {!from && <p className="text-danger">Semua alamatmu sedang ditangguhkan.</p>}
        <label className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-xs font-semibold text-muted">Dari</span>
          {from && <Dot color={from.color} />}
          <select className="input" value={form.addressId} onChange={(e) => set({ addressId: e.target.value })}>
            {mine.map((a) => <option key={a.id} value={a.id}>{a.displayName} ({a.email})</option>)}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <label htmlFor="c-to" className="w-14 shrink-0 text-xs font-semibold text-muted">Kepada</label>
          <input id="c-to" className="input" data-autofocus={!seed.to || undefined} value={form.to} onChange={(e) => set({ to: e.target.value })} placeholder="nama@contoh.com, pisahkan dengan koma" autoCapitalize="none" />
          {!showCc && <button type="button" className="btn btn-ghost !px-2 text-xs" onClick={() => setShowCc(true)}>Cc/Bcc</button>}
        </div>
        {showCc && (['cc', 'bcc'] as const).map((k) => (
          <label key={k} className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-xs font-semibold text-muted capitalize">{k}</span>
            <input className="input" value={form[k]} onChange={(e) => set({ [k]: e.target.value })} autoCapitalize="none" />
          </label>
        ))}
        <label className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-xs font-semibold text-muted">Subjek</span>
          <input className="input" value={form.subject} onChange={(e) => set({ subject: e.target.value })} />
        </label>
        <RichTextEditor initial={form.body} onChange={(body) => set({ body })} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn btn-outline cursor-pointer text-xs focus-within:outline-2">
            <Paperclip className="size-3.5" /> Lampirkan file
            <input type="file" multiple className="sr-only" onChange={pickFiles} />
          </label>
          <span className="text-xs text-muted">Maksimal {d.settings.maxAttachmentMb} MB.</span>
        </div>
        {chips}
      </div>
    </Modal>
  )
}
