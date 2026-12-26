import { useEffect, useRef, useState } from 'react'
import { Bold, Italic, Link2, List, ListOrdered, Underline } from 'lucide-react'
import { cx } from '@/utils/format'
import { isEmail } from '@/utils/validation'

const tools = [
  { cmd: 'bold', label: 'Tebal', icon: Bold },
  { cmd: 'italic', label: 'Miring', icon: Italic },
  { cmd: 'underline', label: 'Garis bawah', icon: Underline },
  { cmd: 'insertUnorderedList', label: 'Daftar poin', icon: List },
  { cmd: 'insertOrderedList', label: 'Daftar nomor', icon: ListOrdered },
] as const

/** Editor teks kaya sederhana berbasis contentEditable. `bare`: tanpa bingkai, toolbar di bawah (ponsel). */
export function RichTextEditor({ initial, onChange, bare }: { initial: string; onChange: (html: string) => void; bare?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const range = useRef<Range | null>(null)
  const [linking, setLinking] = useState(false)
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = initial
    // hanya saat pertama dipasang; setelah itu DOM adalah sumbernya
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const emit = () => onChange(ref.current?.textContent?.trim() || ref.current?.querySelector('li') ? ref.current!.innerHTML : '')
  const run = (cmd: string, value?: string) => {
    ref.current?.focus()
    document.execCommand(cmd, false, value)
    emit()
  }
  const addLink = () => {
    const value = url.trim()
    if (value) {
      const href = /^(https?:|mailto:)/i.test(value) ? value : isEmail(value) ? `mailto:${value}` : `https://${value}`
      const sel = getSelection()
      ref.current?.focus()
      if (range.current && sel) {
        sel.removeAllRanges()
        sel.addRange(range.current)
      }
      if (sel?.isCollapsed) run('insertText', href)
      else run('createLink', href)
    }
    setLinking(false)
    setUrl('')
  }

  const toolbar = (
    <div role="toolbar" aria-label="Format teks" className={cx('flex flex-wrap items-center gap-0.5 border-line', bare ? 'sticky bottom-0 justify-around border-t bg-surface px-2 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]' : 'border-b px-1 py-0.5')}>
      {tools.map((t) => (
        <button key={t.cmd} type="button" className="icon-btn" aria-label={t.label} title={t.label} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t.cmd)}>
          <t.icon className="size-4" />
        </button>
      ))}
      <button
        type="button" className="icon-btn" aria-label="Sisipkan tautan" title="Tautan" aria-expanded={linking}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          const sel = getSelection()
          range.current = sel?.rangeCount ? sel.getRangeAt(0).cloneRange() : null
          setLinking(!linking)
        }}
      >
        <Link2 className="size-4" />
      </button>
      {linking && (
        <span className="flex min-w-0 flex-1 basis-full items-center gap-1 sm:basis-0">
          <input className="input !h-8 min-w-0 flex-1" autoFocus value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLink())} placeholder="contoh.com" aria-label="Alamat tautan" />
          <button type="button" className="btn btn-outline !h-8" onClick={addLink}>Pasang</button>
        </span>
      )}
    </div>
  )

  return (
    <div className={bare ? 'flex flex-1 flex-col' : 'rounded-lg border border-line focus-within:border-primary'}>
      {!bare && toolbar}
      <div
        ref={ref}
        contentEditable
        role="textbox"
        aria-multiline
        aria-label="Isi email"
        data-placeholder="Tulis pesanmu…"
        className={cx('rich-body outline-none', bare ? 'min-h-48 flex-1 px-4 py-3 text-base' : 'max-h-72 min-h-36 overflow-y-auto px-3 py-2.5 text-[13.5px]')}
        onInput={emit}
        suppressContentEditableWarning
      />
      {bare && toolbar}
    </div>
  )
}
