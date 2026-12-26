import { emptyData } from '@/backend/store'
import { DOMAIN } from '@/shared/config'
import type { Activity, ActivityType, Address, Database, Email, Notice, User, UserPrefs } from '@/types'
import { DIMAS_MAIL, type MailRow } from './mailContent'

export const SCHEMA_VERSION = 4
export type MockDb = Database & { schema: number }

export const defaultPrefs = (signature = ''): UserPrefs => ({
  density: 'compact',
  previewPane: true,
  showSnippet: true,
  markReadOnOpen: true,
  defaultSort: 'newest',
  notifyNewMail: true,
  notifyAccount: true,
  confirmDelete: false,
  signature,
})

const HOUR = 3_600_000
const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString()
const paragraphs = (text: string) => text.split('|').map((p) => `<p>${p}</p>`).join('')

/** [nama, username, status, daftar hari sejak daftar, [alamat tambahan]] */
const PEOPLE: [string, string, 'active' | 'inactive', number, string[]][] = [
  ['Dimas Pratama', 'dimas', 'active', 412, ['dimas.kerja', 'belanja.dimas', 'dimas.bacaan', 'dimas.lari', 'mentor.dimas', 'arsip.dimas']],
  ['Sari Wulandari', 'sari', 'active', 388, ['sari.toko', 'sari.order', 'sari.supplier', 'sari.cs', 'sari.retur', 'sari.promo', 'sari.pajak', 'sari.gudang', 'sari.kurir', 'sari.kelas', 'sari.arisan', 'sari.resep', 'sari.travel', 'sari.cadangan']],
  ['Putri Ayuningtyas', 'putri.ayu', 'active', 301, ['studio.putri', 'putri.foto']],
  ['Andi Saputra', 'andisaputra', 'active', 276, ['andi.kantor']],
  ['Nabila Rahmawati', 'nabila', 'inactive', 251, []],
  ['Reza Kurniawan', 'rezak', 'active', 219, ['reza.game', 'reza.beli', 'reza.dev']],
  ['Fajar Nugroho', 'fajarn', 'active', 187, ['fajar.riset']],
  ['Intan Permata', 'intanp', 'active', 154, ['butik.intan', 'intan.kelas']],
  ['Kevin Halim', 'kevinh', 'inactive', 141, ['kevin.lama']],
  ['Lestari Handayani', 'lestari.h', 'active', 118, []],
  ['Made Arya Wibawa', 'madearya', 'active', 96, ['arya.villa', 'arya.tur']],
  ['Ningsih Purnama', 'ningsih', 'active', 72, ['warung.ningsih']],
  ['Oscar Simanjuntak', 'oscars', 'inactive', 58, []],
  ['Citra Kirana', 'citrak', 'active', 37, ['citra.seni']],
  ['Bayu Setiawan', 'bayus', 'active', 21, []],
  ['Aulia Zahra', 'auliaz', 'active', 12, ['aulia.kuliah']],
  ['Galih Prakoso', 'galih', 'active', 6, []],
  ['Wulan Safitri', 'wulans', 'active', 2, ['wulan.daftar']],
]

const NAMES: Record<string, string> = {
  kerja: 'Kerja', belanja: 'Belanja', bacaan: 'Langganan Bacaan', lari: 'Komunitas Lari', mentor: 'Mentoring', arsip: 'Arsip Pribadi',
}
const titleCase = (s: string) => s.split(/[._]/).map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ')

const TOPICS: [string, string, string, (who: string, n: number) => string, (who: string, n: number) => string][] = [
  ['Kurir Cepat', 'resi@kurircepat.id', 'inbox', (_, n) => `Resi KC${48210 + n * 37} sudah dikirim`, (w) => `Halo ${w}, paket kamu sudah meninggalkan gudang asal.`],
  ['Listrik Terang', 'tagihan@listrikterang.id', 'inbox', (_, n) => `Tagihan listrik Rp ${180 + n * 13}.500`, (w) => `${w}, tagihan bulan ini sudah terbit. Bayar sebelum tanggal 20.`],
  ['Kelas Daring', 'info@kelasdaring.id', 'inbox', (_, n) => `Sertifikat modul ${n + 2} tersedia`, (w) => `Selamat ${w}, kamu menyelesaikan modul. Sertifikat bisa diunduh.`],
  ['Arman Yusuf', 'arman.yusuf@gmail.com', 'archive', (w) => `Undangan syukuran untuk ${w}`, () => `Acaranya hari Minggu selepas zuhur. Datang ya.`],
  ['Penawaran Kilat', 'promo@kilat.example', 'spam', (w) => `${w}, voucher misterius menunggu`, () => `Contoh email promosi yang disaring sebagai spam.`],
]

export function createSeed(): MockDb {
  const users: User[] = []
  const addresses: Address[] = []
  const emails: Email[] = []
  let mailNo = 1000
  const nextMail = () => `EM-${++mailNo}`

  PEOPLE.forEach(([name, username, status, days, extra], u) => {
    const id = `USR-${String(u + 1).padStart(3, '0')}`
    const list = [username, ...extra].map((local) => `${local}@${DOMAIN}`)
    list.forEach((email, i) => {
      const local = email.split('@')[0]!
      const key = local.replace(username, '').replace(/[._]/g, '')
      addresses.push({
        id: `ADR-${String(addresses.length + 1).padStart(3, '0')}`,
        userId: id,
        email,
        displayName: i === 0 ? name : (NAMES[key] ?? titleCase(local)),
        status: u === 4 || (u === 8 && i === 1) ? 'suspended' : 'active',
        color: i % 8,
        createdAt: ago(Math.max(1, days * 24 - i * 30)),
      })
    })
    const own = addresses.filter((a) => a.userId === id)
    users.push({
      id,
      name,
      username,
      primaryAddressId: own[0]!.id,
      status,
      createdAt: ago(days * 24),
      lastActiveAt: ago(status === 'active' ? (u * 7) % 90 + 0.2 : 24 * 40),
      color: u % 8,
      recoveryEmail: u === 0 ? 'dimas.pribadi@example.com' : undefined,
      recoveryVerified: u === 0,
      passwordChangedAt: ago(Math.min(days, 45) * 24),
      prefs: defaultPrefs(`Salam,\n${name.split(' ')[0]}`),
      sessions: [
        { id: `${id}-s1`, device: 'Chrome di Windows', location: 'Jakarta, ID', lastSeen: ago(0.1), current: true },
        { id: `${id}-s2`, device: 'Aplikasi web di Android', location: 'Depok, ID', lastSeen: ago(20) },
        { id: `${id}-s3`, device: 'Safari di iPad', location: 'Bandung, ID', lastSeen: ago(24 * 6) },
      ],
    })

    const push = (row: MailRow, box: Address) => {
      const [, folder, hours, who, addr, subject, text, flags = '', files = []] = row
      const outgoing = folder === 'sent' || folder === 'drafts'
      emails.push({
        id: nextMail(),
        addressId: box.id,
        folder,
        fromName: outgoing ? box.displayName : who,
        fromEmail: outgoing ? box.email : addr,
        to: [outgoing ? addr : box.email],
        cc: [],
        bcc: [],
        subject,
        body: paragraphs(text),
        date: ago(hours),
        read: !flags.includes('u'),
        starred: flags.includes('s'),
        attachments: files.map(([n, size]) => ({ name: n, size })),
      })
    }

    if (u === 0) {
      DIMAS_MAIL.forEach((row) => push(row, own[row[0]]!))
    } else {
      const first = name.split(' ')[0]!
      own.slice(0, u === 1 ? 15 : 3).forEach((box, i) => {
        const t = TOPICS[(u + i) % TOPICS.length]!
        const n = u * 3 + i
        push([0, t[2] as MailRow[1], (n * 11) % 340 + 1, t[0], t[1], t[3](first, n), t[4](first, n), n % 3 === 0 ? 'u' : n % 7 === 0 ? 's' : ''], box)
      })
      push([0, 'sent', u * 19 + 3, name, 'halo@kliennova.com', `Konfirmasi jadwal dari ${first}`, `Halo, saya ${first}. Jadwal hari ${['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'][u % 5]} cocok untuk saya.`], own[0]!)
      if (u === 1) {
        push([0, 'inbox', 1.5, 'Grosir Makmur', 'sales@grosirmakmur.co.id', 'Daftar harga kain bulan depan', 'Bu Sari, harga katun naik tipis. Daftar lengkap terlampir.', 'u', [['harga-kain.xlsx', 74000]]], own[0]!)
        push([0, 'inbox', 9, 'Lina (pelanggan)', 'lina.m@gmail.com', 'Bisa tukar ukuran L ke XL?', 'Kak, gamisnya pas di bahu tapi panjangnya kurang.', 'u'], own[4]!)
        push([0, 'drafts', 15, name, 'lina.m@gmail.com', 'Re: Tukar ukuran', 'Bisa Kak, silakan kirim balik barangnya'], own[4]!)
      }
    }
  })

  const nameOf = (i: number) => users[i]!.name
  const activityRows: [number, ActivityType, string, number, Activity['status']?][] = [
    [0, 'login', 'Masuk dari Chrome di Windows', 0.3],
    [0, 'email_send', 'Mengirim "Sampai rumah tanggal 27"', 4],
    [1, 'address_add', 'Menambahkan alamat ke-15', 9, 'warning'],
    [17, 'register', 'Mendaftar akun baru', 48],
    [2, 'login', 'Gagal masuk: password salah', 12, 'failed'],
    [3, 'password_change', 'Mengubah password', 26],
    [5, 'settings_change', 'Mengganti tampilan inbox', 31],
    [4, 'admin_user', 'Admin menonaktifkan akun Nabila Rahmawati', 55, 'warning'],
    [6, 'address_delete', 'Menghapus alamat fajar.tes@horemail.com', 58],
    [7, 'logout', 'Keluar dari sesi', 61],
    [8, 'admin_address', 'Admin menangguhkan kevin.lama@horemail.com', 70, 'warning'],
    [16, 'register', 'Mendaftar akun baru', 144],
    [10, 'login', 'Masuk dari Safari di iPad', 20],
    [11, 'email_send', 'Mengirim "Pesanan katering"', 74],
    [13, 'address_add', 'Menambahkan citra.seni@horemail.com', 90],
    [15, 'register', 'Mendaftar akun baru', 288],
    [9, 'login', 'Masuk dari Firefox di Linux', 100],
    [14, 'register', 'Mendaftar akun baru', 504],
    [0, 'settings_change', 'Memperbarui tanda tangan email', 120],
    [2, 'login', 'Masuk dari Chrome di macOS', 11.8],
    [5, 'logout', 'Keluar dari sesi', 160],
    [12, 'admin_user', 'Admin menonaktifkan akun Oscar Simanjuntak', 200, 'warning'],
    [1, 'login', 'Masuk dari Chrome di Android', 3],
    [6, 'email_send', 'Mengirim "Draf proposal riset"', 230],
    [10, 'address_add', 'Menambahkan arya.tur@horemail.com', 260],
    [3, 'login', 'Masuk dari Edge di Windows', 310],
  ]
  const activities: Activity[] = activityRows
    .map(([u, type, description, hours, status = 'success'], i) => ({
      id: `LOG-${5001 + i}`,
      userId: users[u]!.id,
      actorName: nameOf(u),
      type,
      description,
      at: ago(hours),
      status,
    }))
    .sort((a, b) => b.at.localeCompare(a.at))

  const notice = (i: number, userId: string, type: Notice['type'], title: string, message: string, hours: number, read = false): Notice => ({
    id: `NTF-${i}`, userId, type, title, message, at: ago(hours), read,
  })
  const notices = [
    notice(1, 'USR-001', 'info', 'Email baru', 'Rina Maharani: Revisi terakhir halaman harga', 0.4),
    notice(2, 'USR-001', 'success', 'Alamat ditambahkan', 'arsip.dimas@horemail.com siap dipakai.', 30),
    notice(3, 'USR-001', 'warning', 'Sesi baru terdeteksi', 'Masuk dari Aplikasi web di Android, Depok.', 20),
    notice(4, 'USR-001', 'success', 'Pengaturan disimpan', 'Tanda tangan email diperbarui.', 120, true),
    notice(5, 'USR-002', 'warning', 'Batas alamat tercapai', 'Semua 15 slot alamat sudah terpakai.', 9),
    notice(6, 'admin', 'info', 'Pengguna baru', 'Wulan Safitri baru saja mendaftar.', 48),
    notice(7, 'admin', 'warning', 'Batas alamat', 'Sari Wulandari memakai seluruh 15 slot.', 9),
    notice(8, 'admin', 'error', 'Login gagal', 'Percobaan gagal pada akun putri.ayu.', 12, true),
  ]

  return {
    schema: SCHEMA_VERSION,
    users,
    addresses,
    emails,
    activities,
    notices,
    settings: emptyData().settings,
  }
}
