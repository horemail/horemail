/**
 * Kontrak antara tampilan dan sumber data. Ada dua implementasi:
 * - http.ts      : API Worker (dipakai build produksi).
 * - mock/        : data contoh di browser (hanya build pratinjau dan uji), tidak ikut build produksi.
 * Vite memilih salah satu lewat alias '@backend'.
 */
import type { AccountStatus, Address, ComposeInput, Folder, PlatformSettings, User, UserPrefs } from '@/types'
import type { Store } from './store'

export type Area = 'user' | 'admin'

export interface RegisterInput {
  name: string
  username: string
  password: string
  recoveryEmail?: string
}

export interface ProfilePatch {
  name: string
  username: string
  color: number
}

export interface Backend {
  store: Store
  /** Hanya ada di pratinjau: akun contoh dan tombol reset. */
  preview?: {
    accounts: { label: string; email: string; password: string }[]
    reset(): Promise<void>
  }
  load(area: Area): Promise<void>
  auth: {
    login(email: string, password: string, remember: boolean): Promise<User>
    register(input: RegisterInput): Promise<User>
    logout(): Promise<void>
    requestReset(email: string): Promise<{ previewLink?: string }>
    resetPassword(token: string, password: string): Promise<void>
    changePassword(current: string, next: string): Promise<void>
    endSession(sessionId: string): Promise<void>
  }
  account: {
    updateProfile(patch: ProfilePatch): Promise<void>
    /** String kosong menghapus email pemulihan. */
    setRecoveryEmail(email: string, password: string): Promise<void>
    updatePrefs(patch: Partial<UserPrefs>): Promise<void>
    clearTrashAndSpam(): Promise<void>
  }
  addresses: {
    add(localPart: string, displayName: string): Promise<Address>
    update(addressId: string, patch: { displayName: string; color: number }): Promise<void>
    setPrimary(addressId: string): Promise<void>
    remove(addressId: string): Promise<void>
  }
  mail: {
    setRead(ids: string[], read: boolean): Promise<void>
    setStar(ids: string[], starred: boolean): Promise<void>
    move(ids: string[], folder: Folder): Promise<void>
    restore(ids: string[]): Promise<void>
    destroy(ids: string[]): Promise<void>
    saveDraft(input: ComposeInput): Promise<void>
    /** `notice` menggantikan pesan sukses bawaan bila diisi. */
    send(input: ComposeInput): Promise<{ notice?: string }>
  }
  notices: {
    setRead(ids: string[], read: boolean): Promise<void>
    remove(ids: string[]): Promise<void>
  }
  admin: {
    updateUser(userId: string, patch: ProfilePatch): Promise<void>
    setUserStatus(userId: string, status: AccountStatus): Promise<void>
    removeUser(userId: string): Promise<void>
    setAddressStatus(addressId: string, status: Address['status']): Promise<void>
    removeAddress(addressId: string): Promise<void>
    updateSettings(patch: Partial<PlatformSettings>, description: string): Promise<void>
  }
}
