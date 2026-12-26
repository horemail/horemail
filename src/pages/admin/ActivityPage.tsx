import { useState } from 'react'
import { DataTable, type Column } from '@/components/DataTable'
import { PageHeader } from '@/components/display'
import { useDb } from '@/hooks/useDb'
import { activityLabels } from '@/lib/activity'
import type { Activity, ActivityStatus, ActivityType } from '@/types'
import { formatDateTime, timeAgo } from '@/utils/format'
import { ActivityStatusBadge } from './shared'

export default function ActivityPage() {
  const d = useDb()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<'all' | ActivityType>('all')
  const [status, setStatus] = useState<'all' | ActivityStatus>('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const q = query.trim().toLowerCase()
  const invalid = !!from && !!to && from > to
  const rows = d.activities.filter((a) => {
    const at = +new Date(a.at)
    return (
      !invalid &&
      (type === 'all' || a.type === type) &&
      (status === 'all' || a.status === status) &&
      (!from || at >= +new Date(`${from}T00:00:00`)) &&
      (!to || at <= +new Date(`${to}T23:59:59`)) &&
      (!q || [a.id, a.actorName, a.description].some((v) => v.toLowerCase().includes(q)))
    )
  })
  const reset = () => (setQuery(''), setType('all'), setStatus('all'), setFrom(''), setTo(''))

  const columns: Column<Activity>[] = [
    { key: 'id', header: 'ID', sortValue: (a) => a.id, render: (a) => <span className="text-xs text-muted tabular-nums">{a.id}</span>, className: 'max-xl:hidden' },
    { key: 'user', header: 'Pengguna', sortValue: (a) => a.actorName, render: (a) => <b className="whitespace-nowrap">{a.actorName}</b> },
    { key: 'type', header: 'Jenis', sortValue: (a) => activityLabels[a.type], render: (a) => <span className="whitespace-nowrap">{activityLabels[a.type]}</span> },
    { key: 'desc', header: 'Deskripsi', sortValue: (a) => a.description, render: (a) => <span className="text-muted">{a.description}</span> },
    { key: 'at', header: 'Waktu', sortValue: (a) => a.at, render: (a) => <span className="whitespace-nowrap text-muted">{formatDateTime(a.at)}</span> },
    { key: 'status', header: 'Status', sortValue: (a) => a.status, render: (a) => <ActivityStatusBadge status={a.status} /> },
  ]

  return (
    <div>
      <PageHeader title="Log aktivitas" description={`${d.activities.length} catatan`} />
      {invalid && <p role="alert" className="mb-2 text-xs text-danger">Tanggal "Dari" harus sebelum tanggal "Sampai".</p>}
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(a) => a.id}
        resetKey={`${query}|${type}|${status}|${from}|${to}`}
        initialSort={{ key: 'at', dir: 'desc' }}
        toolbar={{
          query,
          onQuery: setQuery,
          placeholder: 'Cari pengguna, deskripsi, ID',
          filters: [
            { label: 'Jenis aktivitas', value: type, options: [{ value: 'all', label: 'Semua aktivitas' }, ...(Object.keys(activityLabels) as ActivityType[]).map((t) => ({ value: t, label: activityLabels[t] }))], onChange: (v) => setType(v as typeof type) },
            { label: 'Status', value: status, options: [{ value: 'all', label: 'Semua status' }, { value: 'success', label: 'Berhasil' }, { value: 'warning', label: 'Perhatian' }, { value: 'failed', label: 'Gagal' }], onChange: (v) => setStatus(v as typeof status) },
          ],
          dates: { from, to, onFrom: setFrom, onTo: setTo },
          onReset: reset,
        }}
        renderCard={(a) => (
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <b className="min-w-0 truncate text-sm">{activityLabels[a.type]}</b>
              <span className="shrink-0 text-xs text-muted">{timeAgo(a.at)}</span>
            </div>
            <p className="line-clamp-2 text-[13px] text-muted">{a.actorName}: {a.description}</p>
            {a.status !== 'success' && <div className="mt-1"><ActivityStatusBadge status={a.status} /></div>}
          </div>
        )}
      />
    </div>
  )
}
