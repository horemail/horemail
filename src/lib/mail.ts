import type { ComposeInput, Database, Email, MailView } from '@/types'
import { htmlToText } from '@/utils/html'
import { isEmail } from '@/utils/validation'

export const splitRecipients = (v: string) => v.split(/[,;\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean)

export const inView = (e: Email, view: MailView) =>
  view === 'starred' ? e.starred && e.folder !== 'trash' && e.folder !== 'spam' : e.folder === view

export function mailForUser(d: Database, userId: string) {
  const boxes = new Set(d.addresses.filter((a) => a.userId === userId).map((a) => a.id))
  return d.emails.filter((e) => boxes.has(e.addressId))
}

export function unreadByAddress(d: Database) {
  const map = new Map<string, number>()
  for (const e of d.emails) if (e.folder === 'inbox' && !e.read) map.set(e.addressId, (map.get(e.addressId) ?? 0) + 1)
  return map
}

export function searchMail(list: Email[], query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter((e) => [e.fromName, e.fromEmail, e.subject, htmlToText(e.body)].some((v) => v.toLowerCase().includes(q)))
}

/** Pemeriksaan awal di browser agar pesan cepat muncul. Server tetap penentu akhir. */
export function composeError(d: Database, input: ComposeInput): string {
  const to = splitRecipients(input.to)
  const all = [...to, ...splitRecipients(input.cc), ...splitRecipients(input.bcc)]
  if (!to.length) return 'Isi minimal satu penerima di kolom Kepada.'
  const bad = all.find((a) => !isEmail(a))
  if (bad) return `"${bad}" bukan alamat email yang valid.`
  const from = d.addresses.find((a) => a.id === input.addressId)
  if (!from || from.status !== 'active') return 'Alamat pengirim sedang ditangguhkan.'
  const total = input.attachments.reduce((n, a) => n + a.size, 0)
  if (total > d.settings.maxAttachmentMb * 1024 * 1024) return `Total lampiran melebihi ${d.settings.maxAttachmentMb} MB.`
  return ''
}
