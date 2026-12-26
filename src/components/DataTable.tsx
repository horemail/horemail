import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, SearchX } from 'lucide-react'
import { cx } from '@/utils/format'
import { EmptyState } from './display'
import { TableToolbar, type Toolbar } from './TableToolbar'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  sortValue?: (row: T) => string | number
  className?: string
}

interface Props<T> {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  toolbar: Toolbar
  /** Baris ringkas untuk ponsel. Bila ada onRowClick, jangan isi elemen interaktif. */
  renderCard: (row: T) => ReactNode
  initialSort: { key: string; dir: 'asc' | 'desc' }
  onRowClick?: (row: T) => void
  /** Berubah saat filter/pencarian berubah, untuk kembali ke halaman 1. */
  resetKey?: string
}

export function DataTable<T>({ rows, columns, rowKey, toolbar, renderCard, initialSort, onRowClick, resetKey = '' }: Props<T>) {
  const [sort, setSort] = useState(initialSort)
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)

  useEffect(() => setPage(1), [resetKey, size])

  const sorted = useMemo(() => {
    const value = columns.find((c) => c.key === sort.key)?.sortValue
    if (!value) return rows
    return [...rows].sort((a, b) => {
      const x = value(a)
      const y = value(b)
      const n = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id', { numeric: true })
      return sort.dir === 'asc' ? n : -n
    })
  }, [rows, columns, sort])

  const pages = Math.max(1, Math.ceil(sorted.length / size))
  const current = Math.min(page, pages)
  const visible = sorted.slice((current - 1) * size, current * size)
  const toggle = (key: string) => setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))
  const sortable = columns.filter((c) => c.sortValue)

  const bar = (
    <TableToolbar
      toolbar={toolbar}
      count={rows.length}
      sort={{
        key: sort.key,
        dir: sort.dir,
        options: sortable.map((c) => ({ key: c.key, label: c.header })),
        onKey: (key) => setSort((s) => ({ ...s, key })),
        onDir: () => setSort((s) => ({ ...s, dir: s.dir === 'asc' ? 'desc' : 'asc' })),
      }}
    />
  )

  return (
    <>
    {bar}
    <div className="panel min-w-0 overflow-hidden">
      {!visible.length ? (
        <EmptyState icon={<SearchX />} title="Tidak ada data yang cocok" hint="Ubah kata kunci atau filter." />
      ) : (
        <>
          <ul className="divide-y divide-line md:hidden">
            {visible.map((row) => (
              <li key={rowKey(row)}>
                {onRowClick
                  ? <button type="button" className="block w-full px-3 py-2.5 text-left active:bg-surface-2" onClick={() => onRowClick(row)}>{renderCard(row)}</button>
                  : <div className="px-3 py-2.5">{renderCard(row)}</div>}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line">
                  {columns.map((c) => (
                    <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={cx('px-3 py-2 text-xs font-bold whitespace-nowrap text-muted', c.className)}>
                      {c.sortValue ? (
                        <button className="inline-flex items-center gap-1 hover:text-ink" onClick={() => toggle(c.key)}>
                          {c.header}
                          {sort.key !== c.key ? <ChevronsUpDown className="size-3 opacity-50" /> : sort.dir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
                        </button>
                      ) : c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((row) => (
                  <tr key={rowKey(row)} className={cx('hover:bg-surface-2/60', onRowClick && 'cursor-pointer')} onClick={(e) => !(e.target as HTMLElement).closest('button,a,[role="menu"]') && onRowClick?.(row)}>
                    {columns.map((c) => <td key={c.key} className={cx('px-3 py-2 align-middle', c.className)}>{c.render(row)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-muted">
        <span className="tabular-nums">{sorted.length ? `${(current - 1) * size + 1}–${Math.min(current * size, sorted.length)} dari ${sorted.length}` : '0 data'}</span>
        <div className="flex items-center gap-1">
          <select className="input !w-auto max-md:!hidden" aria-label="Baris per halaman" value={size} onChange={(e) => setSize(Number(e.target.value))}>
            {[10, 20, 50].map((n) => <option key={n} value={n}>{n} / hal</option>)}
          </select>
          <button className="icon-btn" aria-label="Halaman sebelumnya" disabled={current <= 1} onClick={() => setPage(current - 1)}><ChevronLeft className="size-4" /></button>
          <span className="tabular-nums">{current}/{pages}</span>
          <button className="icon-btn" aria-label="Halaman berikutnya" disabled={current >= pages} onClick={() => setPage(current + 1)}><ChevronRight className="size-4" /></button>
        </div>
      </div>
    </div>
    </>
  )
}
