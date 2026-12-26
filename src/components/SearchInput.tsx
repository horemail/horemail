import type { Ref } from 'react'
import { Search, X } from 'lucide-react'
import { cx } from '@/utils/format'

export function SearchInput({ value, onChange, placeholder, className, inputRef, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string; inputRef?: Ref<HTMLInputElement>; autoFocus?: boolean }) {
  return (
    <div className={cx('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" />
      <input ref={inputRef} autoFocus={autoFocus} className="input pr-8 pl-8.5" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && (
        <button type="button" aria-label="Hapus pencarian" className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-1 text-muted hover:text-ink" onClick={() => onChange('')}>
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}
