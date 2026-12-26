import { useSyncExternalStore } from 'react'
import { backend } from '@backend'

/** Data yang sudah dimuat dari sumber aktif (API, atau data contoh di pratinjau). */
export const useDb = () => useSyncExternalStore(backend.store.subscribe, () => backend.store.get().data)
export const useBackendState = () => useSyncExternalStore(backend.store.subscribe, backend.store.get)
