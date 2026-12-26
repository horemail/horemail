import { cloneElement, useId, useState, type InputHTMLAttributes, type ReactElement, type ReactNode } from 'react'
import { Check, Eye, EyeOff } from 'lucide-react'
import { cx } from '@/utils/format'
import { passwordChecks, passwordScore } from '@/utils/validation'

/** Label + pesan galat yang terhubung ke input lewat id/aria. */
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: ReactNode; children: ReactElement<Record<string, unknown>> }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold">{label}</label>
      {cloneElement(children, { id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-note` : undefined })}
      {(error || hint) && (
        <p id={`${id}-note`} className={cx('mt-1 text-xs', error ? 'text-danger' : 'text-muted')}>{error || hint}</p>
      )}
    </div>
  )
}

export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className="input pr-10" />
      <button
        type="button"
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
        aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
        aria-pressed={show}
        onClick={() => setShow(!show)}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function PasswordStrength({ value }: { value: string }) {
  if (!value) return null
  const score = passwordScore(value)
  const word = score <= 1 ? 'Lemah' : score === 2 ? 'Cukup' : score === 3 ? 'Baik' : 'Kuat'
  const color = score <= 1 ? 'bg-danger-solid' : score === 2 ? 'bg-amber-500' : score === 3 ? 'bg-blue' : 'bg-emerald-500'
  return (
    <div className="mt-1.5">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1">
          {[1, 2, 3, 4].map((i) => <span key={i} className={cx('h-1 rounded-full', i <= score ? color : 'bg-surface-2')} />)}
        </div>
        <span className="text-xs font-semibold">{word}</span>
      </div>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-xs">
        {passwordChecks(value).map((c) => (
          <li key={c.label} className={cx('flex items-center gap-1', c.ok ? 'text-success' : 'text-muted')}>
            {c.ok ? <Check className="size-3" /> : <span className="mx-1 size-1 rounded-full bg-current" />}
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center gap-3 py-2.5 text-left">
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-line')}>
        <span className={cx('absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform', checked && 'translate-x-4')} />
      </span>
    </button>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label, full }: { value: T; options: { value: T; label: string; icon?: ReactNode }[]; onChange: (v: T) => void; label: string; full?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('max-w-full rounded-lg bg-surface-2 p-0.5', full ? 'flex w-full' : 'inline-flex')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx('flex h-8 items-center gap-1.5 rounded-md text-[13px] font-semibold whitespace-nowrap', full ? 'h-9 min-w-0 flex-1 justify-center px-1' : 'px-3', value === o.value ? 'bg-surface text-primary-ink shadow-soft' : 'text-muted hover:text-ink')}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}
