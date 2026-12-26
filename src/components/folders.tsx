import { Archive, FileText, Inbox, Send, ShieldAlert, Star, Trash2 } from 'lucide-react'
import { inView } from '@/lib/mail'
import type { Email, MailView } from '@/types'

export const FOLDERS: { view: MailView; label: string; icon: React.ReactNode }[] = [
  { view: 'inbox', label: 'Inbox', icon: <Inbox /> },
  { view: 'starred', label: 'Starred', icon: <Star /> },
  { view: 'sent', label: 'Sent', icon: <Send /> },
  { view: 'drafts', label: 'Drafts', icon: <FileText /> },
  { view: 'archive', label: 'Archive', icon: <Archive /> },
  { view: 'spam', label: 'Spam', icon: <ShieldAlert /> },
  { view: 'trash', label: 'Trash', icon: <Trash2 /> },
]

/** Angka di samping folder: belum dibaca (Inbox, Spam) atau jumlah draft. */
export function folderBadge(mail: Email[], view: MailView) {
  if (view === 'inbox' || view === 'spam') return mail.filter((e) => inView(e, view) && !e.read).length
  if (view === 'drafts') return mail.filter((e) => e.folder === 'drafts').length
  return 0
}
