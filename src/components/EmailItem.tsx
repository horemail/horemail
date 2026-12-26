import { useRef } from 'react'
import { Check, Paperclip, Star } from 'lucide-react'
import type { Address, Email, UserPrefs } from '@/types'
import { cx, formatShort, hashColor } from '@/utils/format'
import { htmlToText } from '@/utils/html'
import { Avatar, Dot } from './display'

export interface EmailItemProps {
  email: Email
  prefs: UserPrefs
  /** Ditampilkan saat melihat "Semua alamat". */
  mailbox?: Address
  selected: boolean
  active: boolean
  mobile: boolean
  /** Mode pilih (ponsel): ketuk baris berarti memilih. */
  selecting: boolean
  onSelect: () => void
  onOpen: () => void
  onStar: () => void
}

/** Tekan lama untuk memilih, seperti aplikasi email di ponsel. */
function useLongPress(run: () => void) {
  const timer = useRef<number>(0)
  const fired = useRef(false)
  const start = useRef({ x: 0, y: 0 })
  const cancel = () => clearTimeout(timer.current)
  return {
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false
      start.current = { x: e.clientX, y: e.clientY }
      cancel()
      timer.current = window.setTimeout(() => {
        fired.current = true
        run()
      }, 450)
    },
    onPointerMove: (e: React.PointerEvent) => Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10 && cancel(),
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClickCapture: (e: React.MouseEvent) => {
      if (!fired.current) return
      fired.current = false
      e.preventDefault()
      e.stopPropagation()
    },
  }
}

const info = (email: Email) => {
  const outgoing = email.folder === 'sent' || email.folder === 'drafts'
  return {
    who: outgoing ? `Kepada: ${email.to.join(', ') || '(belum diisi)'}` : email.fromName,
    address: outgoing ? email.to[0] ?? '' : email.fromEmail,
    avatar: outgoing ? (email.to[0] ?? '?') : email.fromName,
    openLabel: `${!email.read ? 'Belum dibaca. ' : ''}Buka ${email.subject || '(tanpa subjek)'} dari ${email.fromName}`,
  }
}

export function EmailItem(props: EmailItemProps) {
  return props.mobile ? <MobileRow {...props} /> : <DesktopRow {...props} />
}

/** Ponsel: tiga baris saja. Avatar sekaligus menjadi kotak centang. */
function MobileRow({ email, prefs, mailbox, selected, selecting, onSelect, onOpen, onStar }: EmailItemProps) {
  const { who, address, avatar, openLabel } = info(email)
  const unread = !email.read
  const press = useLongPress(onSelect)
  return (
    <li data-email={email.id} {...press} className={cx('relative flex items-stretch select-none [-webkit-touch-callout:none]', selected && 'bg-primary-soft')}>
      {unread && <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-r bg-primary" />}
      <button type="button" role="checkbox" aria-checked={selected} aria-label={`Pilih email: ${email.subject}`} onClick={onSelect} className={cx('flex shrink-0 items-start pr-3 pl-3.5', prefs.density === 'compact' ? 'pt-3' : 'pt-4')}>
        {selected ? (
          <span className="flex size-10 items-center justify-center rounded-full bg-primary text-white"><Check className="size-5" /></span>
        ) : (
          <Avatar name={avatar} color={hashColor(address || 'x')} size={40} />
        )}
      </button>
      <div className={cx('relative min-w-0 flex-1 border-b border-line', prefs.density === 'compact' ? 'py-2.5' : 'py-3.5')}>
        <button type="button" onClick={selecting ? onSelect : onOpen} aria-label={openLabel} className="block w-full pr-3 text-left leading-5">
          <span className="flex items-baseline gap-2">
            <span className={cx('min-w-0 flex-1 truncate text-[14.5px]', unread ? 'font-extrabold' : 'font-medium')}>{who}</span>
            <span className={cx('shrink-0 text-xs tabular-nums', unread ? 'font-bold text-primary-ink' : 'text-muted')}>{formatShort(email.date)}</span>
          </span>
          <span className="flex items-center gap-1.5 pr-7">
            <span className={cx('truncate text-[13.5px]', unread && 'font-bold')}>
              {email.folder === 'drafts' && <span className="text-danger">Draft: </span>}
              {email.subject || '(tanpa subjek)'}
            </span>
            {email.attachments.length > 0 && <Paperclip className="size-3.5 shrink-0 text-muted" aria-label="Ada lampiran" />}
          </span>
          <span className="flex items-center gap-1.5 pr-7 text-[13px] text-muted">
            {mailbox && <Dot color={mailbox.color} className="!size-2" />}
            <span className="truncate">{prefs.showSnippet ? htmlToText(email.body) || 'Belum ada isi' : address}</span>
          </span>
        </button>
        {!selecting && (
          <button type="button" className="absolute right-0.5 bottom-1 flex size-10 items-center justify-center text-muted" aria-label={email.starred ? 'Hapus bintang' : 'Beri bintang'} aria-pressed={email.starred} onClick={onStar}>
            <Star className={cx('size-4.5', email.starred && 'fill-amber-400 text-amber-500')} />
          </button>
        )}
      </div>
    </li>
  )
}

function DesktopRow({ email, prefs, mailbox, selected, active, onSelect, onOpen, onStar }: EmailItemProps) {
  const { who, address, avatar, openLabel } = info(email)
  const unread = !email.read
  return (
    <li
      data-email={email.id}
      className={cx(
        'group relative flex items-start gap-2 pr-2 pl-3 transition-colors',
        prefs.density === 'compact' ? 'py-2' : 'py-3.5',
        active ? 'bg-primary-soft' : selected ? 'bg-primary-soft/60' : unread ? 'bg-surface hover:bg-surface-2' : 'bg-surface-2/45 hover:bg-surface-2',
      )}
    >
      {unread && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-primary" />}
      <input type="checkbox" className="mt-2 shrink-0" checked={selected} onChange={onSelect} aria-label={`Pilih email: ${email.subject}`} />
      <Avatar name={avatar} color={hashColor(address || 'x')} size={32} />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left leading-snug" aria-label={openLabel}>
        <span className="flex items-baseline gap-2">
          <span className={cx('min-w-0 flex-1 truncate text-[13px]', unread ? 'font-extrabold' : 'font-medium')}>{who}</span>
          <span className={cx('shrink-0 text-[11px] tabular-nums', unread ? 'font-bold text-primary-ink' : 'text-muted')}>{formatShort(email.date)}</span>
        </span>
        <span className="block truncate text-[11px] text-muted">{address}</span>
        <span className={cx('block truncate text-[13px]', unread ? 'font-bold' : '')}>
          {email.folder === 'drafts' && <span className="text-danger">Draft: </span>}
          {email.subject || '(tanpa subjek)'}
        </span>
        {prefs.showSnippet && <span className="block truncate text-xs text-muted">{htmlToText(email.body) || 'Belum ada isi'}</span>}
        {mailbox && (
          <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted"><Dot color={mailbox.color} className="!size-2" /><span className="truncate">{mailbox.email}</span></span>
        )}
      </button>
      <span className="flex shrink-0 flex-col items-center">
        <button type="button" className="icon-btn !size-7" aria-label={email.starred ? 'Hapus bintang' : 'Beri bintang'} aria-pressed={email.starred} onClick={onStar}>
          <Star className={cx('size-4', email.starred && 'fill-amber-400 text-amber-500')} />
        </button>
        {email.attachments.length > 0 && <Paperclip className="mt-1 size-3.5 text-muted" aria-label="Ada lampiran" />}
      </span>
    </li>
  )
}
