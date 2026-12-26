/**
 * Nama yang tidak boleh didaftarkan pengguna: alamat verifikasi kepemilikan domain/sertifikat,
 * kotak peran (RFC 2142), dan nama yang mudah dipakai menyamar sebagai pengelola.
 * Server memakai daftar yang sama dan menjadi penentu akhir.
 */
const RESERVED = [
  'abuse', 'admin', 'administrator', 'api', 'app', 'autoconfig', 'autodiscover', 'billing', 'bounce', 'bounces',
  'cdn', 'compliance', 'contact', 'daemon', 'dkim', 'dmarc', 'dns', 'donotreply', 'email', 'ftp', 'halo',
  'hello', 'help', 'hostmaster', 'imap', 'info', 'isatap', 'legal', 'localhost', 'mail', 'mailerdaemon',
  'marketing', 'moderator', 'mx', 'news', 'newsletter', 'noc', 'nobody', 'noreply', 'notifications', 'null',
  'official', 'pop', 'pop3', 'postmaster', 'privacy', 'root', 'sales', 'security', 'smtp', 'spf',
  'ssladmin', 'sslwebmaster', 'staff', 'superuser', 'support', 'sysadmin', 'system', 'team', 'unsubscribe',
  'usenet', 'uucp', 'web', 'webmaster', 'wpad', 'www',
]

const set = new Set(RESERVED)

/** Tanda pemisah diabaikan, jadi "post.master" dan "no-reply" ikut tertolak. */
export const isReservedName = (name: string) => {
  const plain = name.toLowerCase().replace(/[._-]/g, '')
  return set.has(plain) || plain.includes('horemail')
}
