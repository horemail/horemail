/**
 * Sumber data produksi: semua operasi lewat API Worker di /api.
 * Sesi memakai cookie HttpOnly yang diatur server, jadi tidak ada token di JavaScript.
 * Endpoint dibangun bertahap (Fase 2-9); sebelum itu, aplikasi menampilkan bahwa server belum tersedia.
 */
import type { ComposeInput, Database, Email } from '@/types'
import { errorMessage } from '@/utils/errors'
import type { Area, Backend } from './types'
import { createStore, emptyData } from './store'

interface Bootstrap {
  userId?: string | null
  adminEmail?: string
  data?: Partial<Database>
}

const store = createStore({ status: 'loading', data: emptyData(), userId: null })
let area: Area = 'user'

async function request<T = void>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const form = body instanceof FormData
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body !== undefined && !form ? { 'Content-Type': 'application/json', ...headers } : headers,
      body: form ? body : body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.')
  }
  const json = res.headers.get('content-type')?.includes('application/json')
  const payload = json ? ((await res.json().catch(() => null)) as { error?: string } | null) : null
  if (res.ok && json) return payload as T
  if (res.status === 401 && area === 'user' && !path.startsWith('/auth/')) store.set({ userId: null })
  if (payload?.error) throw new Error(payload.error)
  if (res.status === 401 || res.status === 403) throw new Error('Akses ditolak.')
  throw new Error(res.ok ? 'Server belum tersedia.' : `Server belum tersedia (kode ${res.status}).`)
}

async function fetchState() {
  const res = await request<Bootstrap>('GET', area === 'admin' ? '/admin/bootstrap' : '/bootstrap')
  const empty = emptyData()
  store.set({
    status: 'ready',
    userId: res.userId ?? null,
    adminEmail: res.adminEmail,
    data: { ...empty, ...res.data, settings: { ...empty.settings, ...res.data?.settings } },
    error: undefined,
  })
}

/** Ambil ulang data setelah perubahan. Kegagalan di sini tidak membatalkan perubahan yang sudah berhasil. */
const refresh = () => fetchState().catch(() => {})

async function change<T = void>(method: string, path: string, body?: unknown, headers?: Record<string, string>) {
  const result = await request<T>(method, path, body, headers)
  await refresh()
  return result
}

/** Perubahan kecil yang sering (baca, bintang, pindah): tampilan diubah dulu, dipulihkan bila server menolak. */
async function optimistic(patch: (d: Database) => Partial<Database>, method: string, path: string, body: unknown) {
  const before = store.get().data
  store.set({ data: { ...before, ...patch(before) } })
  try {
    await request(method, path, body)
  } catch (e) {
    store.set({ data: before })
    await refresh()
    throw e
  }
}

const patchMail = (ids: string[], patch: Partial<Email>, body: object) =>
  optimistic(
    (d) => ({ emails: d.emails.map((e) => (ids.includes(e.id) ? { ...e, ...patch } : e)) }),
    'PATCH',
    '/mail',
    { ids, ...body },
  )

function composeForm(input: ComposeInput) {
  const form = new FormData()
  const { attachments, ...fields } = input
  form.set('message', JSON.stringify({ ...fields, keep: attachments.filter((a) => !a.file).map((a) => a.name) }))
  attachments.forEach((a) => a.file && form.append('files', a.file, a.name))
  return form
}

const noticesPath = () => (area === 'admin' ? '/admin/notices' : '/notices')

const currentUser = () => {
  const { data, userId } = store.get()
  const user = data.users.find((u) => u.id === userId)
  if (!user) throw new Error('Sesi tidak ditemukan. Silakan masuk lagi.')
  return user
}

export const backend: Backend = {
  store,

  async load(next) {
    area = next
    if (store.get().status !== 'ready') store.set({ status: 'loading', error: undefined })
    try {
      await fetchState()
    } catch (e) {
      store.set({ status: 'error', error: errorMessage(e) })
    }
  },

  auth: {
    async login(email, password, remember) {
      await change('POST', '/auth/login', { email, password, remember })
      return currentUser()
    },
    async register(input) {
      await change('POST', '/auth/register', input)
      return currentUser()
    },
    async logout() {
      await request('POST', '/auth/logout', {})
      store.set({ userId: null, data: { ...emptyData(), settings: store.get().data.settings } })
    },
    async requestReset(email) {
      await request('POST', '/auth/forgot', { email })
      return {}
    },
    resetPassword: (token, password) => request('POST', '/auth/reset', { token, password }),
    changePassword: (current, next) => change('POST', '/auth/password', { current, next }),
    endSession: (id) => change('DELETE', `/auth/sessions/${encodeURIComponent(id)}`),
  },

  account: {
    updateProfile: (patch) => change('PATCH', '/account/profile', patch),
    setRecoveryEmail: (email, password) => change('PUT', '/account/recovery-email', { email, password }),
    updatePrefs: (patch) => change('PATCH', '/account/prefs', patch),
    clearTrashAndSpam: () => change('POST', '/mail/empty-junk', {}),
  },

  addresses: {
    async add(localPart, displayName) {
      const { id } = await change<{ id: string }>('POST', '/addresses', { localPart, displayName })
      const address = store.get().data.addresses.find((a) => a.id === id)
      if (!address) throw new Error('Alamat dibuat, tetapi belum termuat. Muat ulang halaman.')
      return address
    },
    update: (id, patch) => change('PATCH', `/addresses/${encodeURIComponent(id)}`, patch),
    setPrimary: (id) => change('POST', `/addresses/${encodeURIComponent(id)}/primary`, {}),
    remove: (id) => change('DELETE', `/addresses/${encodeURIComponent(id)}`),
  },

  mail: {
    setRead: (ids, read) => patchMail(ids, { read }, { read }),
    setStar: (ids, starred) => patchMail(ids, { starred }, { starred }),
    move: (ids, folder) => change('PATCH', '/mail', { ids, folder }),
    restore: (ids) => change('POST', '/mail/restore', { ids }),
    destroy: (ids) => change('POST', '/mail/delete', { ids }),
    saveDraft: (input) => change('POST', '/mail/drafts', composeForm(input)),
    async send(input) {
      await change('POST', '/mail/send', composeForm(input), { 'Idempotency-Key': input.requestId ?? crypto.randomUUID() })
      return {}
    },
  },

  notices: {
    setRead: (ids, read) =>
      optimistic((d) => ({ notices: d.notices.map((n) => (ids.includes(n.id) ? { ...n, read } : n)) }), 'PATCH', noticesPath(), { ids, read }),
    remove: (ids) =>
      optimistic((d) => ({ notices: d.notices.filter((n) => !ids.includes(n.id)) }), 'POST', `${noticesPath()}/delete`, { ids }),
  },

  admin: {
    updateUser: (id, patch) => change('PATCH', `/admin/users/${encodeURIComponent(id)}`, patch),
    setUserStatus: (id, status) => change('PUT', `/admin/users/${encodeURIComponent(id)}/status`, { status }),
    removeUser: (id) => change('DELETE', `/admin/users/${encodeURIComponent(id)}`),
    setAddressStatus: (id, status) => change('PUT', `/admin/addresses/${encodeURIComponent(id)}/status`, { status }),
    removeAddress: (id) => change('DELETE', `/admin/addresses/${encodeURIComponent(id)}`),
    updateSettings: (patch, description) => change('PATCH', '/admin/settings', { patch, description }),
  },
}
