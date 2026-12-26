/** Penyimpanan data contoh di browser. Hanya dipakai build pratinjau dan uji. */
import { createSeed, SCHEMA_VERSION, type MockDb } from './seed'

const DB_KEY = 'horemail:db'
const SESSION_KEY = 'horemail:session'

const storage = (kind: 'local' | 'session') => (kind === 'local' ? localStorage : sessionStorage)

export const session = {
  get(): string | null {
    try {
      return sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY)
    } catch {
      return null
    }
  },
  set(userId: string, remember: boolean) {
    session.clear()
    try {
      storage(remember ? 'local' : 'session').setItem(SESSION_KEY, userId)
    } catch {
      /* penyimpanan diblokir */
    }
  },
  clear() {
    try {
      localStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      /* penyimpanan diblokir */
    }
  },
}

function load(): MockDb {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb
      if (parsed.schema === SCHEMA_VERSION) return parsed
    }
  } catch {
    /* data rusak: mulai dari awal */
  }
  const seed = createSeed()
  persist(seed)
  return seed
}

function persist(db: MockDb) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    /* penyimpanan penuh atau diblokir: data tetap ada di memori */
  }
}

let state: MockDb | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((fn) => fn())

export const db = {
  get: (): MockDb => (state ??= load()),
  /** Ubah salinan data lalu simpan. */
  update(mutate: (draft: MockDb) => void) {
    const draft = structuredClone(db.get())
    mutate(draft)
    state = draft
    persist(draft)
    emit()
  },
  reset() {
    state = createSeed()
    persist(state)
    emit()
  },
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
  reload() {
    state = load()
    emit()
  },
}

// Sinkron antar-tab: tab admin mengubah batas alamat, tab pengguna langsung mengikuti.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY) db.reload()
  })
}
