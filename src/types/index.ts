export type ID = string
export type ThemeMode = 'light' | 'dark' | 'system'
export type Folder = 'inbox' | 'sent' | 'drafts' | 'archive' | 'spam' | 'trash'
export type MailView = Folder | 'starred'
export type AccountStatus = 'active' | 'inactive'
export type ActivityStatus = 'success' | 'warning' | 'failed'
export type NoticeType = 'success' | 'error' | 'warning' | 'info'

export interface UserPrefs {
  density: 'compact' | 'comfortable'
  previewPane: boolean
  showSnippet: boolean
  markReadOnOpen: boolean
  defaultSort: 'newest' | 'oldest'
  notifyNewMail: boolean
  notifyAccount: boolean
  confirmDelete: boolean
  signature: string
}

export interface LoginSession {
  id: ID
  device: string
  location: string
  lastSeen: string
  current?: boolean
}

export interface User {
  id: ID
  name: string
  username: string
  primaryAddressId: ID
  status: AccountStatus
  createdAt: string
  lastActiveAt: string
  color: number
  /** Opsional, di luar horemail.com; dipakai untuk mengirim link reset password. */
  recoveryEmail?: string
  recoveryVerified?: boolean
  passwordChangedAt: string
  prefs: UserPrefs
  sessions: LoginSession[]
}

export interface Address {
  id: ID
  userId: ID
  email: string
  displayName: string
  status: 'active' | 'suspended'
  color: number
  createdAt: string
}

export interface Attachment {
  name: string
  size: number
  /** Hanya ada pada file yang baru dipilih dan belum diunggah. */
  file?: File
}

export interface ComposeInput {
  draftId?: string
  /** Kunci idempotensi: kirim ulang dengan kunci yang sama tidak boleh mengirim dua kali. */
  requestId?: string
  addressId: string
  to: string
  cc: string
  bcc: string
  subject: string
  body: string
  attachments: Attachment[]
}

export interface Email {
  id: ID
  /** Kotak surat pemilik. */
  addressId: ID
  folder: Folder
  prevFolder?: Folder
  fromName: string
  fromEmail: string
  to: string[]
  cc: string[]
  bcc: string[]
  subject: string
  body: string
  date: string
  read: boolean
  starred: boolean
  attachments: Attachment[]
}

export interface Activity {
  id: ID
  userId: ID | null
  actorName: string
  type: ActivityType
  description: string
  at: string
  status: ActivityStatus
}

export type ActivityType =
  | 'login'
  | 'logout'
  | 'register'
  | 'address_add'
  | 'address_delete'
  | 'address_update'
  | 'password_change'
  | 'settings_change'
  | 'email_send'
  | 'admin_user'
  | 'admin_address'
  | 'admin_settings'

export interface Notice {
  id: ID
  /** ID pengguna, atau 'admin'. */
  userId: ID
  type: NoticeType
  title: string
  message: string
  at: string
  read: boolean
}

export interface PlatformSettings {
  platformName: string
  logo: 'envelope' | 'spark' | 'at'
  description: string
  version: string
  maxAddresses: number
  domains: string[]
  maxAttachmentMb: number
  allowExternalRecipients: boolean
  adminNotifyNewUser: boolean
  adminNotifyLimit: boolean
}

/** Data yang boleh dilihat pemakai saat ini (pengguna: miliknya sendiri; admin: seluruh platform). */
export interface Database {
  users: User[]
  addresses: Address[]
  emails: Email[]
  activities: Activity[]
  notices: Notice[]
  settings: PlatformSettings
}
