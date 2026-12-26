import { DOMAIN } from '@/shared/config'
import type { Database } from '@/types'
import { usernameError } from '@/utils/validation'

/** Alamat milik satu pengguna; alamat utama di urutan pertama. */
export function addressesForUser(d: Database, userId: string) {
  const primary = d.users.find((u) => u.id === userId)?.primaryAddressId
  return d.addresses
    .filter((a) => a.userId === userId)
    .sort((a, b) => Number(b.id === primary) - Number(a.id === primary) || a.createdAt.localeCompare(b.createdAt))
}

/**
 * Pemeriksaan awal alamat baru. Keunikan hanya bisa dicek terhadap data yang ada di browser,
 * jadi server tetap penentu akhir.
 */
export function newAddressError(d: Database, userId: string, localPart: string): string {
  if (addressesForUser(d, userId).length >= d.settings.maxAddresses) return `Batas ${d.settings.maxAddresses} alamat sudah tercapai.`
  const bad = usernameError(localPart)
  if (bad) return bad
  if (d.addresses.some((a) => a.email === `${localPart}@${DOMAIN}`)) return 'Alamat ini sudah dipakai.'
  return ''
}
