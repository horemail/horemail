import { useState } from 'react'
import { ArrowDown, ArrowUp, SlidersHorizontal } from 'lucide-react'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { FilterDropdown } from './Dropdown'
import { Modal } from './Modal'
import { SearchInput } from './SearchInput'

export interface FilterSpec {
  label: string
  value: string
  /** Opsi pertama adalah nilai netral ("all"). */
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

export interface Toolbar {
  query: string
  onQuery: (value: string) => void
  placeholder: string
  filters?: FilterSpec[]
  dates?: { from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void }
  onReset?: () => void
}

interface SortControl {
  key: string
  dir: 'asc' | 'desc'
  options: { key: string; label: string }[]
  onKey: (key: string) => void
  onDir: () => void
}

/** Pencarian dan filter. Di ponsel semua filter dan urutan masuk ke satu lembar. */
export function TableToolbar({ toolbar, sort, count }: { toolbar: Toolbar; sort: SortControl; count: number }) {
  const mobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const { query, onQuery, placeholder, filters = [], dates, onReset } = toolbar
  const active = filters.filter((f) => f.value !== f.options[0]!.value).length + (dates?.from ? 1 : 0) + (dates?.to ? 1 : 0)

  const dateInput = (label: string, value: string, onChange: (v: string) => void) => (
    <label className="flex min-w-0 items-center gap-1.5 text-xs text-muted max-md:flex-col max-md:items-stretch">
      {label}
      <input type="date" className="input md:!w-auto" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )

  if (!mobile)
    return (
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <SearchInput className="min-w-48 flex-1 sm:max-w-xs" value={query} onChange={onQuery} placeholder={placeholder} />
        {filters.map((f) => <FilterDropdown key={f.label} label={f.label} align="left" value={f.value} options={f.options} onChange={f.onChange} />)}
        {dates && dateInput('Dari', dates.from, dates.onFrom)}
        {dates && dateInput('Sampai', dates.to, dates.onTo)}
        {onReset && (query || active > 0) && <button className="btn btn-ghost text-xs" onClick={onReset}>Bersihkan</button>}
      </div>
    )

  return (
    <div className="mb-2 flex items-center gap-2">
      <SearchInput className="min-w-0 flex-1" value={query} onChange={onQuery} placeholder={placeholder} />
      <button type="button" className="btn btn-outline relative !w-11 shrink-0 !px-0" aria-label={active ? `Filter dan urutkan, ${active} aktif` : 'Filter dan urutkan'} onClick={() => setOpen(true)}>
        <SlidersHorizontal className="size-4.5" />
        {active > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-4.5 rounded-full bg-primary px-1 text-[10px] leading-4.5 text-white">{active}</span>}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Filter dan urutkan"
        footer={
          <>
            <button className="btn btn-outline" disabled={!active && !query} onClick={() => (onReset ? onReset() : (onQuery(''), filters.forEach((f) => f.onChange(f.options[0]!.value))))}>Bersihkan</button>
            <button className="btn btn-primary flex-1" onClick={() => setOpen(false)}>Tampilkan {count} data</button>
          </>
        }
      >
        <div className="space-y-3">
          {filters.map((f) => (
            <label key={f.label} className="block text-xs font-semibold">
              {f.label}
              <select className="input mt-1" value={f.value} onChange={(e) => f.onChange(e.target.value)}>
                {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          ))}
          {dates && (
            <div className="grid grid-cols-2 gap-2">
              {dateInput('Dari', dates.from, dates.onFrom)}
              {dateInput('Sampai', dates.to, dates.onTo)}
            </div>
          )}
          <div className="text-xs font-semibold">
            <label htmlFor="sort-mobile">Urutkan</label>
            <div className="mt-1 flex gap-2">
              <select id="sort-mobile" className="input min-w-0 flex-1" value={sort.key} onChange={(e) => sort.onKey(e.target.value)}>
                {sort.options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </select>
              <button type="button" className="btn btn-outline shrink-0 font-medium" onClick={sort.onDir}>
                {sort.dir === 'asc' ? <><ArrowUp className="size-4" /> Naik</> : <><ArrowDown className="size-4" /> Turun</>}
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
