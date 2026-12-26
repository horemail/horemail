import { useState } from 'react'
import { Archive, ArchiveRestore, ArrowLeft, EllipsisVertical, FileText, Forward, Mail, Paperclip, Reply, ShieldAlert, ShieldCheck, Star, Trash2 } from 'lucide-react'
import { useCompose } from '@/contexts/ComposeContext'
import { useIsMobile } from '@/hooks/useMediaQuery'
import type { useMailActions } from '@/hooks/useMailActions'
import type { Address, Email } from '@/types'
import { cx, formatDateTime, formatSize, hashColor } from '@/utils/format'
import { escapeHtml, sanitizeHtml } from '@/utils/html'
import { ActionSheet, type SheetAction } from './ActionSheet'
import { Avatar, Badge, Dot } from './display'

interface Props {
  email: Email
  mailbox?: Address
  actions: ReturnType<typeof useMailActions>
  onBack: () => void
  /** Tombol kembali selalu tampil bila tidak ada panel daftar di samping. */
  showBack: boolean
}

export function EmailPreview({ email, mailbox, actions, onBack, showBack }: Props) {
  const compose = useCompose()
  const mobile = useIsMobile()
  const [more, setMore] = useState(false)
  const outgoing = email.folder === 'sent' || email.folder === 'drafts'
  const inTrash = email.folder === 'trash'

  const quoted = `<p><br></p><blockquote><p>Pada ${formatDateTime(email.date)}, ${escapeHtml(email.fromName)} &lt;${escapeHtml(email.fromEmail)}&gt; menulis:</p>${email.body}</blockquote>`
  const subjectWith = (prefix: string) => (email.subject.toLowerCase().startsWith(prefix.toLowerCase()) ? email.subject : `${prefix} ${email.subject}`)
  const reply = () => compose({ addressId: email.addressId, to: outgoing ? email.to.join(', ') : email.fromEmail, subject: subjectWith('Re:'), body: quoted })
  const forward = () => compose({ addressId: email.addressId, subject: subjectWith('Fwd:'), body: quoted, attachments: email.attachments })

  const then = async (run: Promise<boolean>) => (await run) && onBack()

  const star: SheetAction = { label: email.starred ? 'Hapus bintang' : 'Beri bintang', icon: <Star className={cx(email.starred && 'fill-amber-400 text-amber-500')} />, onClick: () => actions.star([email.id], !email.starred) }
  const unread: SheetAction = { label: 'Tandai belum dibaca', icon: <Mail />, onClick: () => (actions.read([email.id], false), showBack && onBack()) }
  const archive: SheetAction | null =
    email.folder === 'archive' ? { label: 'Keluarkan dari arsip', icon: <ArchiveRestore />, onClick: () => then(actions.restore([email.id])) }
      : inTrash ? { label: 'Pulihkan', icon: <ArchiveRestore />, onClick: () => then(actions.restore([email.id])) }
        : { label: 'Arsipkan', icon: <Archive />, onClick: () => then(actions.archive([email.id])) }
  const spam: SheetAction | null =
    email.folder === 'spam' ? { label: 'Bukan spam', icon: <ShieldCheck />, onClick: () => then(actions.restore([email.id])) }
      : !inTrash && !outgoing ? { label: 'Pindahkan ke Spam', icon: <ShieldAlert />, onClick: () => then(actions.spam([email.id])) }
        : null
  const remove: SheetAction = { label: inTrash ? 'Hapus permanen' : 'Hapus', icon: <Trash2 />, onClick: () => then(inTrash ? actions.destroy([email.id]) : actions.trash([email.id])) }

  const tool = (a: SheetAction) => (
    <button key={a.label} type="button" className="icon-btn [&>svg]:size-4.5" aria-label={a.label} title={a.label} onClick={a.onClick}>{a.icon}</button>
  )
  // Ponsel: hanya dua aksi utama di bilah, sisanya di lembar aksi.
  const toolbar = mobile ? [archive, remove] : [star, unread, archive, spam, remove]

  return (
    <article className="flex min-h-dvh flex-col bg-surface md:h-full md:min-h-0" aria-label="Detail email">
      <div className="sticky top-0 z-10 flex items-center gap-0.5 border-b border-line bg-surface px-2 py-1 max-md:h-13 md:top-13 lg:static">
        {showBack && <button type="button" className="icon-btn" aria-label="Kembali ke daftar" title="Kembali ke daftar" onClick={onBack}><ArrowLeft className="size-5" /></button>}
        <span className="flex-1" />
        {toolbar.map((a) => a && tool(a))}
        {mobile && <button type="button" className="icon-btn" aria-label="Aksi lainnya" onClick={() => setMore(true)}><EllipsisVertical className="size-5" /></button>}
      </div>

      <div className="min-h-0 flex-1 md:overflow-y-auto">
        <div className="anim-page mx-auto max-w-2xl px-4 py-4 md:px-6">
          <div className="flex items-start gap-2">
            <h1 className="min-w-0 flex-1 text-xl font-extrabold break-words">{email.subject || '(tanpa subjek)'}</h1>
            {mobile && (
              <button type="button" className="icon-btn -mt-1.5 -mr-2" aria-label={star.label} aria-pressed={email.starred} onClick={star.onClick}>
                <Star className={cx('size-5', email.starred && 'fill-amber-400 text-amber-500')} />
              </button>
            )}
          </div>
          {mailbox && <div className="mt-1.5"><Badge><Dot color={mailbox.color} className="!size-2" />{mailbox.email}</Badge></div>}
          <div className="mt-3 flex items-start gap-3 border-b border-line pb-3">
            <Avatar name={email.fromName} color={hashColor(email.fromEmail)} size={38} />
            <div className="min-w-0 flex-1 text-[13px] break-words">
              <p className="font-bold">{email.fromName}</p>
              <p className="text-xs text-muted">{email.fromEmail}</p>
              <p className="mt-1 text-xs text-muted">Kepada: {email.to.join(', ') || '(belum diisi)'}</p>
              {email.cc.length > 0 && <p className="text-xs text-muted">Cc: {email.cc.join(', ')}</p>}
              {email.bcc.length > 0 && <p className="text-xs text-muted">Bcc: {email.bcc.join(', ')}</p>}
              <time className="mt-0.5 block text-xs text-muted" dateTime={email.date}>{formatDateTime(email.date)}</time>
            </div>
          </div>
          <div className="rich-body py-4 text-[15px] leading-relaxed break-words md:text-[14px]" dangerouslySetInnerHTML={{ __html: sanitizeHtml(email.body) }} />
          {email.attachments.length > 0 && (
            <section className="border-t border-line py-3">
              <h2 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted"><Paperclip className="size-3.5" /> {email.attachments.length} lampiran</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {email.attachments.map((a, i) => (
                  <li key={`${a.name}-${i}`} className="flex items-center gap-2.5 rounded-lg border border-line p-2">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-ink"><FileText className="size-4" /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold">{a.name}</span>
                      <span className="block text-xs text-muted">{formatSize(a.size)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!mobile && (
            <div className="flex flex-wrap gap-2 border-t border-line py-3">
              <button className="btn btn-primary" onClick={reply}><Reply className="size-4" /> Balas</button>
              <button className="btn btn-outline" onClick={forward}><Forward className="size-4" /> Teruskan</button>
            </div>
          )}
        </div>
      </div>

      {mobile && (
        <div className="sticky bottom-0 grid grid-cols-2 gap-2 border-t border-line bg-surface px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button className="btn btn-primary !h-11" onClick={reply}><Reply className="size-4" /> Balas</button>
          <button className="btn btn-outline !h-11" onClick={forward}><Forward className="size-4" /> Teruskan</button>
        </div>
      )}
      <ActionSheet open={more} onClose={() => setMore(false)} title="Aksi email" actions={[unread, ...(spam ? [spam] : [])]} />
    </article>
  )
}
