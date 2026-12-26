import { isReservedName } from '@/shared/reserved'
import { DOMAIN } from '@/shared/config'

export const isEmail = (v: string) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/i.test(v.trim())

export const usernameError = (v: string) => {
  if (!v) return 'Username wajib diisi.'
  if (v.length < 3) return 'Minimal 3 karakter.'
  if (v.length > 30) return 'Maksimal 30 karakter.'
  if (!/^[a-z0-9]+([._-][a-z0-9]+)*$/.test(v)) return 'Pakai huruf kecil, angka, titik, - atau _ (tidak di awal/akhir).'
  if (isReservedName(v)) return 'Nama ini dicadangkan untuk sistem. Pilih nama lain.'
  return ''
}

/** Email pemulihan opsional; bila diisi harus di luar horemail.com agar tetap bisa dibuka saat lupa password. */
export const recoveryEmailError = (v: string) => {
  if (!v.trim()) return ''
  if (!isEmail(v)) return 'Format email belum benar.'
  if (v.trim().toLowerCase().endsWith(`@${DOMAIN}`)) return `Pakai alamat di luar ${DOMAIN}.`
  return ''
}

export const passwordChecks = (v: string) => [
  { label: 'Minimal 8 karakter', ok: v.length >= 8 },
  { label: 'Huruf besar dan kecil', ok: /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { label: 'Angka', ok: /\d/.test(v) },
  { label: 'Simbol', ok: /[^A-Za-z0-9]/.test(v) },
]

export const passwordScore = (v: string) => passwordChecks(v).filter((c) => c.ok).length

/** Aturan minimum: 8 karakter dan sedikitnya 3 dari 4 kriteria. */
export const passwordError = (v: string) => {
  if (!v) return 'Password wajib diisi.'
  if (v.length < 8) return 'Minimal 8 karakter.'
  if (passwordScore(v) < 3) return 'Tambahkan huruf besar, angka, atau simbol.'
  return ''
}
