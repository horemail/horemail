/**
 * Sumber data CONTOH untuk pratinjau dan uji otomatis. Tidak ikut build produksi
 * (lihat alias '@backend' di vite.config.ts). Tidak ada email yang benar-benar dikirim,
 * dan password tidak pernah disimpan.
 */
import type { Backend, ProfilePatch } from '../types'
import { createStore } from '../store'
import { addressesForUser, newAddressError } from '@/lib/address'
import { composeError, splitRecipients } from '@/lib/mail'
import { DOMAIN } from '@/shared/config'
import type { ActivityStatus, ActivityType, Address, ComposeInput, Database, Email, Folder, NoticeType, User } from '@/types'
import { uid } from '@/utils/format'
import { sanitizeHtml } from '@/utils/html'
import { db, session } from './db'
import { defaultPrefs } from './seed'

const PASSWORD = 'demo1234'
const WRONG_LOGIN = 'Alamat email atau password salah.'

const store = createStore({ status: 'ready', data: db.get(), userId: session.get() })
const sync = () => store.set({ data: db.get(), userId: session.get() })
db.subscribe(sync)

const fail = (message: string): never => {
  throw new Error(message)
}
const me = () => session.get() ?? fail('Sesi tidak ditemukan. Silakan masuk lagi.')

function log(d: Database, userId: string | null, type: ActivityType, description: string, status: ActivityStatus = 'success') {
  const actorName = d.users.find((u) => u.id === userId)?.name ?? 'Administrator'
  d.activities.unshift({ id: uid('LOG'), userId, actorName, type, description, at: new Date().toISOString(), status })
  d.activities.splice(500)
}

function notify(d: Database, userId: string, type: NoticeType, title: string, message: string) {
  const user = d.users.find((u) => u.id === userId)
  if (user && !(title === 'Email baru' ? user.prefs.notifyNewMail : user.prefs.notifyAccount)) return
  d.notices.unshift({ id: uid('NTF'), userId, type, title, message, at: new Date().toISOString(), read: false })
  d.notices.splice(200)
}

const patchMail = async (ids: string[], fn: (e: Email) => void) =>
  db.update((d) => d.emails.forEach((e) => ids.includes(e.id) && fn(e)))

function toRecord(d: Database, input: ComposeInput, folder: Folder): Email {
  const from = d.addresses.find((a) => a.id === input.addressId) ?? fail('Alamat pengirim tidak ditemukan.')
  return {
    id: input.draftId ?? uid('EM'),
    addressId: from.id,
    folder,
    fromName: from.displayName,
    fromEmail: from.email,
    to: splitRecipients(input.to),
    cc: splitRecipients(input.cc),
    bcc: splitRecipients(input.bcc),
    subject: input.subject.trim(),
    body: sanitizeHtml(input.body),
    date: new Date().toISOString(),
    read: true,
    starred: d.emails.find((e) => e.id === input.draftId)?.starred ?? false,
    attachments: input.attachments.map(({ name, size }) => ({ name, size })),
  }
}

function updateUser(userId: string, patch: ProfilePatch, byAdmin: boolean) {
  if (db.get().users.some((u) => u.id !== userId && u.username === patch.username)) fail('Username sudah dipakai.')
  db.update((d) => {
    Object.assign(d.users.find((u) => u.id === userId)!, patch)
    log(d, userId, byAdmin ? 'admin_user' : 'settings_change', byAdmin ? `Admin mengedit pengguna ${patch.name}` : 'Memperbarui informasi akun')
  })
}

function removeAddress(addressId: string, byAdmin: boolean) {
  const current = db.get()
  const a = current.addresses.find((x) => x.id === addressId) ?? fail('Alamat tidak ditemukan.')
  if (current.users.find((u) => u.id === a.userId)?.primaryAddressId === a.id)
    fail('Alamat utama tidak bisa dihapus. Jadikan alamat lain sebagai utama dulu.')
  db.update((d) => {
    d.addresses = d.addresses.filter((x) => x.id !== addressId)
    d.emails = d.emails.filter((e) => e.addressId !== addressId)
    log(d, byAdmin ? null : a.userId, byAdmin ? 'admin_address' : 'address_delete', `${byAdmin ? 'Admin menghapus' : 'Menghapus'} ${a.email}`)
    if (!byAdmin) notify(d, a.userId, 'info', 'Alamat dihapus', `${a.email} dan seluruh emailnya sudah dihapus.`)
  })
}

const checkPassword = (userId: string, password: string) => {
  // Akun contoh memakai satu password; akun yang dibuat di pratinjau menerima password apa pun yang cukup panjang.
  const sample = /^USR-\d{3}$/.test(userId)
  return sample ? password === PASSWORD : password.length >= 8
}

export const backend: Backend = {
  store,

  preview: {
    accounts: [
      { label: 'Dimas, 7 alamat', email: `dimas@${DOMAIN}`, password: PASSWORD },
      { label: 'Sari, slot penuh', email: `sari@${DOMAIN}`, password: PASSWORD },
    ],
    async reset() {
      session.clear()
      db.reset()
    },
  },

  async load() {
    sync()
  },

  auth: {
    async login(email, password, remember) {
      const d = db.get()
      const address = d.addresses.find((a) => a.email === email.trim().toLowerCase())
      const user = d.users.find((u) => u.id === address?.userId)
      if (!user) return fail(WRONG_LOGIN)
      if (!checkPassword(user.id, password)) {
        db.update((x) => log(x, user.id, 'login', 'Gagal masuk: password salah', 'failed'))
        fail(WRONG_LOGIN)
      }
      if (user.status !== 'active') fail('Akun ini dinonaktifkan oleh admin.')
      session.set(user.id, remember)
      db.update((x) => {
        x.users.find((u) => u.id === user.id)!.lastActiveAt = new Date().toISOString()
        log(x, user.id, 'login', 'Masuk ke akun')
      })
      return user
    },

    async register({ name, username, recoveryEmail }) {
      const d = db.get()
      const email = `${username}@${DOMAIN}`
      if (d.users.some((u) => u.username === username)) fail('Username sudah dipakai.')
      if (d.addresses.some((a) => a.email === email)) fail('Alamat email sudah terdaftar.')
      const now = new Date().toISOString()
      const userId = uid('NEW')
      const addressId = uid('ADR')
      const user: User = {
        id: userId,
        name: name.trim(),
        username,
        primaryAddressId: addressId,
        status: 'active',
        createdAt: now,
        lastActiveAt: now,
        color: d.users.length % 8,
        recoveryEmail: recoveryEmail?.trim().toLowerCase() || undefined,
        recoveryVerified: false,
        passwordChangedAt: now,
        prefs: defaultPrefs(`Salam,\n${name.trim().split(' ')[0]}`),
        sessions: [{ id: uid('SES'), device: 'Browser ini', location: 'Pratinjau', lastSeen: now, current: true }],
      }
      session.set(userId, false)
      db.update((draft) => {
        draft.users.push(user)
        draft.addresses.push({ id: addressId, userId, email, displayName: user.name, status: 'active', color: 0, createdAt: now })
        draft.emails.push({
          id: uid('EM'), addressId, folder: 'inbox', fromName: 'Tim horemail', fromEmail: `halo@${DOMAIN}`, to: [email], cc: [], bcc: [],
          subject: `Selamat datang, ${user.name.split(' ')[0]}`,
          body: '<p>Akunmu sudah aktif.</p><p>Coba tambah alamat kedua untuk memisahkan urusan kerja dan pribadi.</p>',
          date: now, read: false, starred: false, attachments: [],
        })
        log(draft, userId, 'register', `Mendaftar dengan ${email}`)
        notify(draft, userId, 'success', 'Akun dibuat', 'Selamat datang di horemail.')
        if (draft.settings.adminNotifyNewUser) notify(draft, 'admin', 'info', 'Pengguna baru', `${user.name} baru saja mendaftar.`)
      })
      return user
    },

    async logout() {
      const id = session.get()
      session.clear()
      if (id) db.update((d) => log(d, id, 'logout', 'Keluar dari akun'))
      else sync()
    },

    async requestReset() {
      return { previewLink: '/reset-password?token=pratinjau' }
    },

    async resetPassword(token) {
      if (!token) fail('Link reset tidak berlaku.')
    },

    async changePassword(current) {
      const userId = me()
      if (!checkPassword(userId, current)) fail('Password saat ini salah.')
      db.update((d) => {
        d.users.find((u) => u.id === userId)!.passwordChangedAt = new Date().toISOString()
        log(d, userId, 'password_change', 'Mengubah password')
        notify(d, userId, 'success', 'Password diperbarui', 'Password berhasil diperbarui.')
      })
    },

    async endSession(sessionId) {
      const userId = me()
      db.update((d) => {
        const user = d.users.find((u) => u.id === userId)!
        user.sessions = user.sessions.filter((s) => s.id !== sessionId)
        log(d, userId, 'logout', 'Mengakhiri sesi di perangkat lain')
      })
    },
  },

  account: {
    async updateProfile(patch) {
      updateUser(me(), patch, false)
    },
    async setRecoveryEmail(email, password) {
      const userId = me()
      if (!checkPassword(userId, password)) fail('Password saat ini salah.')
      db.update((d) => {
        const user = d.users.find((u) => u.id === userId)!
        user.recoveryEmail = email.trim().toLowerCase() || undefined
        user.recoveryVerified = false
        log(d, userId, 'settings_change', 'Mengubah email pemulihan')
      })
    },
    async updatePrefs(patch) {
      const userId = me()
      db.update((d) => {
        Object.assign(d.users.find((u) => u.id === userId)!.prefs, patch)
        log(d, userId, 'settings_change', 'Mengubah preferensi email')
      })
    },
    async clearTrashAndSpam() {
      const userId = me()
      db.update((d) => {
        const boxes = new Set(d.addresses.filter((a) => a.userId === userId).map((a) => a.id))
        d.emails = d.emails.filter((e) => !(boxes.has(e.addressId) && (e.folder === 'trash' || e.folder === 'spam')))
        log(d, userId, 'settings_change', 'Mengosongkan Spam dan Trash')
      })
    },
  },

  addresses: {
    async add(localPart, displayName) {
      const userId = me()
      const error = newAddressError(db.get(), userId, localPart)
      if (error) fail(error)
      const mine = addressesForUser(db.get(), userId)
      const used = (color: number) => mine.filter((m) => m.color === color).length
      const address: Address = {
        id: uid('ADR'),
        userId,
        email: `${localPart}@${DOMAIN}`,
        displayName: displayName.trim() || localPart,
        status: 'active',
        color: [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => used(a) - used(b))[0]!,
        createdAt: new Date().toISOString(),
      }
      db.update((d) => {
        d.addresses.push(address)
        log(d, userId, 'address_add', `Menambahkan ${address.email}`)
        notify(d, userId, 'success', 'Alamat ditambahkan', `${address.email} berhasil ditambahkan.`)
        if (mine.length + 1 >= d.settings.maxAddresses) {
          notify(d, userId, 'warning', 'Batas alamat tercapai', `Batas maksimal ${d.settings.maxAddresses} alamat tercapai.`)
          if (d.settings.adminNotifyLimit)
            notify(d, 'admin', 'warning', 'Batas alamat', `${d.users.find((u) => u.id === userId)!.name} memakai seluruh slot.`)
        }
      })
      return address
    },
    async update(addressId, patch) {
      if (!patch.displayName.trim()) fail('Nama tampilan wajib diisi.')
      db.update((d) => {
        const a = d.addresses.find((x) => x.id === addressId)!
        a.displayName = patch.displayName.trim()
        a.color = patch.color
        log(d, a.userId, 'address_update', `Mengubah nama tampilan ${a.email}`)
      })
    },
    async setPrimary(addressId) {
      const a = db.get().addresses.find((x) => x.id === addressId) ?? fail('Alamat tidak ditemukan.')
      if (a.status !== 'active') fail('Alamat yang ditangguhkan tidak bisa jadi utama.')
      db.update((d) => {
        d.users.find((u) => u.id === a.userId)!.primaryAddressId = a.id
        log(d, a.userId, 'address_update', `Menjadikan ${a.email} alamat utama`)
      })
    },
    async remove(addressId) {
      removeAddress(addressId, false)
    },
  },

  mail: {
    setRead: (ids, read) => patchMail(ids, (e) => (e.read = read)),
    setStar: (ids, starred) => patchMail(ids, (e) => (e.starred = starred)),
    move: (ids, folder) =>
      patchMail(ids, (e) => {
        if (e.folder === folder) return
        e.prevFolder = e.folder
        e.folder = folder
      }),
    restore: (ids) =>
      patchMail(ids, (e) => {
        const outgoing = e.prevFolder === 'sent' || e.prevFolder === 'drafts'
        e.folder = e.prevFolder && e.prevFolder !== e.folder && e.prevFolder !== 'trash' ? e.prevFolder : outgoing ? e.prevFolder! : 'inbox'
        delete e.prevFolder
      }),
    async destroy(ids) {
      db.update((d) => {
        d.emails = d.emails.filter((e) => !ids.includes(e.id))
      })
    },
    async saveDraft(input) {
      const record = toRecord(db.get(), input, 'drafts')
      db.update((d) => {
        d.emails = d.emails.filter((e) => e.id !== record.id)
        d.emails.push(record)
      })
    },
    async send(input) {
      const d = db.get()
      const error = composeError(d, input)
      if (error) fail(error)
      const record = toRecord(d, input, 'sent')
      const recipients = new Set([...record.to, ...record.cc, ...record.bcc])
      if (!d.settings.allowExternalRecipients && [...recipients].some((r) => !d.addresses.some((a) => a.email === r)))
        fail('Admin membatasi pengiriman hanya ke alamat di platform ini.')
      db.update((x) => {
        x.emails = x.emails.filter((e) => e.id !== record.id)
        x.emails.push(record)
        const from = x.addresses.find((a) => a.id === record.addressId)!
        // Pratinjau: penerima yang merupakan alamat platform menerima salinan di Inbox-nya.
        for (const recipient of recipients) {
          const target = x.addresses.find((a) => a.email === recipient)
          if (!target) continue
          x.emails.push({ ...record, id: uid('EM'), addressId: target.id, folder: 'inbox', read: false, starred: false, bcc: [] })
          notify(x, target.userId, 'info', 'Email baru', `${record.fromName}: ${record.subject || '(tanpa subjek)'}`)
        }
        log(x, from.userId, 'email_send', `Mengirim "${record.subject || '(tanpa subjek)'}"`)
      })
      return { notice: 'Pratinjau: email tercatat di Terkirim, tidak dikirim ke internet.' }
    },
  },

  notices: {
    async setRead(ids, read) {
      db.update((d) => d.notices.forEach((n) => ids.includes(n.id) && (n.read = read)))
    },
    async remove(ids) {
      db.update((d) => {
        d.notices = d.notices.filter((n) => !ids.includes(n.id))
      })
    },
  },

  admin: {
    async updateUser(userId, patch) {
      updateUser(userId, patch, true)
    },
    async setUserStatus(userId, status) {
      db.update((d) => {
        const user = d.users.find((u) => u.id === userId)!
        user.status = status
        log(d, userId, 'admin_user', `Admin ${status === 'active' ? 'mengaktifkan' : 'menonaktifkan'} akun ${user.name}`, status === 'active' ? 'success' : 'warning')
      })
    },
    async removeUser(userId) {
      db.update((d) => {
        const user = d.users.find((u) => u.id === userId)!
        const boxes = new Set(d.addresses.filter((a) => a.userId === userId).map((a) => a.id))
        d.users = d.users.filter((u) => u.id !== userId)
        d.addresses = d.addresses.filter((a) => a.userId !== userId)
        d.emails = d.emails.filter((e) => !boxes.has(e.addressId))
        d.notices = d.notices.filter((n) => n.userId !== userId)
        log(d, null, 'admin_user', `Admin menghapus pengguna ${user.name}`, 'warning')
      })
    },
    async setAddressStatus(addressId, status) {
      db.update((d) => {
        const a = d.addresses.find((x) => x.id === addressId)!
        a.status = status
        log(d, null, 'admin_address', `Admin ${status === 'active' ? 'mengaktifkan' : 'menangguhkan'} ${a.email}`, status === 'active' ? 'success' : 'warning')
        notify(d, a.userId, status === 'active' ? 'info' : 'warning', 'Status alamat', `${a.email} ${status === 'active' ? 'aktif kembali' : 'ditangguhkan'}.`)
      })
    },
    async removeAddress(addressId) {
      removeAddress(addressId, true)
    },
    async updateSettings(patch, description) {
      db.update((d) => {
        Object.assign(d.settings, patch)
        log(d, null, 'admin_settings', description)
      })
    },
  },
}
