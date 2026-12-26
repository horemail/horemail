import type { ReactNode } from 'react'

export function Topbar({ start, children }: { start: ReactNode; children: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-13 shrink-0 items-center gap-2 border-b border-line bg-surface px-2.5 md:px-3">
      <div className="flex min-w-0 flex-1 items-center gap-2">{start}</div>
      <div className="flex shrink-0 items-center gap-0.5">{children}</div>
    </header>
  )
}
