import { APP_VERSION, DOMAIN, MAX_ADDRESSES, MAX_ATTACHMENT_MB } from '@/shared/config'
import type { Database } from '@/types'

export interface State {
  status: 'loading' | 'ready' | 'error'
  data: Database
  /** ID pengguna yang sedang masuk, atau null. */
  userId: string | null
  /** Identitas admin yang sudah diverifikasi server lewat Cloudflare Access. */
  adminEmail?: string
  error?: string
}

export const emptyData = (): Database => ({
  users: [],
  addresses: [],
  emails: [],
  activities: [],
  notices: [],
  settings: {
    platformName: 'horemail',
    logo: 'envelope',
    description: 'Satu akun untuk semua alamat emailmu.',
    version: APP_VERSION,
    maxAddresses: MAX_ADDRESSES,
    domains: [DOMAIN],
    maxAttachmentMb: MAX_ATTACHMENT_MB,
    allowExternalRecipients: true,
    adminNotifyNewUser: true,
    adminNotifyLimit: true,
  },
})

export function createStore(initial: State) {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set(patch: Partial<State>) {
      state = { ...state, ...patch }
      listeners.forEach((fn) => fn())
    },
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
  }
}

export type Store = ReturnType<typeof createStore>
