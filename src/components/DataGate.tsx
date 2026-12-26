import { useEffect, type ReactNode } from 'react'
import { CloudOff, RotateCw } from 'lucide-react'
import { backend } from '@backend'
import type { Area } from '@/backend/types'
import { useBackendState } from '@/hooks/useDb'
import { EmptyState, ListSkeleton } from './display'

/** Menahan tampilan sampai data awal termuat, dan menjelaskan bila gagal. */
export function DataGate({ area, children }: { area: Area; children: ReactNode }) {
  const { status, error } = useBackendState()

  useEffect(() => {
    void backend.load(area)
  }, [area])

  if (status === 'ready') return children
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-4">
      {status === 'loading' ? (
        <div role="status" aria-label="Memuat" className="panel">
          <ListSkeleton rows={5} />
        </div>
      ) : (
        <div role="alert">
          <EmptyState
            icon={<CloudOff />}
            title="Tidak bisa memuat horemail"
            hint={error}
            action={<button className="btn btn-primary" onClick={() => void backend.load(area)}><RotateCw className="size-4" /> Coba lagi</button>}
          />
        </div>
      )}
    </main>
  )
}
