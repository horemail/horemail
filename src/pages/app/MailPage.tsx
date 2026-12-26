import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Archive, ArchiveRestore, ArrowDownUp, ArrowLeft, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, EllipsisVertical, Filter, Inbox, ListChecks, MailOpen, Mail, MousePointerClick, Search, SearchX, ShieldAlert, ShieldCheck, SlidersHorizontal, Star, Trash2, X } from 'lucide-react'
import { ActionSheet, type SheetAction } from '@/components/ActionSheet'
import { EmptyState } from '@/components/display'
import { FilterDropdown } from '@/components/Dropdown'
import { EmailList } from '@/components/EmailList'
import { EmailPreview } from '@/components/EmailPreview'
import { FOLDERS, folderBadge } from '@/components/folders'
import { Segmented } from '@/components/form'
import { SearchInput } from '@/components/SearchInput'
import { useActiveAddress } from '@/contexts/ActiveAddressContext'
import { useCompose } from '@/contexts/ComposeContext'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useDb } from '@/hooks/useDb'
import { useMailActions } from '@/hooks/useMailActions'
import { useIsMobile, useMediaQuery } from '@/hooks/useMediaQuery'
import { hasOverlay } from '@/hooks/useOverlay'
import { inView, mailForUser, searchMail } from '@/lib/mail'
import type { Email, MailView } from '@/types'
import { cx } from '@/utils/format'

const FILTERS = [
  { value: 'all', label: 'Semua' },
  { value: 'unread', label: 'Belum dibaca' },
  { value: 'read', label: 'Sudah dibaca' },
  { value: 'starred', label: 'Berbintang' },
  { value: 'attachment', label: 'Ada lampiran' },
] as const
type FilterValue = (typeof FILTERS)[number]['value']
const SORTS = [{ value: 'newest' as const, label: 'Terbaru' }, { value: 'oldest' as const, label: 'Terlama' }]
const PAGE = 20

export default function MailPage({ view }: { view: MailView }) {
  const { emailId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const d = useDb()
  const user = useCurrentUser()!
  const { addresses, activeId } = useActiveAddress()
  const compose = useCompose()
  const actions = useMailActions(user.prefs)
  const mobile = useIsMobile()
  const wide = useMediaQuery('(min-width: 1024px)')
  const split = wide && user.prefs.previewPane

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterValue>('all')
  const [sort, setSort] = useState(user.prefs.defaultSort)
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [selecting, setSelecting] = useState(false)
  const [searching, setSearching] = useState(false)
  const [sheet, setSheet] = useState<'folder' | 'view' | 'more' | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const listScroll = useRef(0)

  const title = FOLDERS.find((f) => f.view === view)!.label
  const mine = mailForUser(d, user.id)
  const inBox = mine.filter((e) => activeId === 'all' || e.addressId === activeId)
  const inFolder = inBox.filter((e) => inView(e, view))
  const list = searchMail(inFolder, query)
    .filter((e) => ({ all: true, unread: !e.read, read: e.read, starred: e.starred, attachment: e.attachments.length > 0 })[filter])
    .sort((a, b) => (sort === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)))

  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const current = Math.min(page, pages)
  const visible = list.slice((current - 1) * PAGE, current * PAGE)
  const open = mine.find((e) => e.id === emailId)
  const selected = list.filter((e) => picked.has(e.id)).map((e) => e.id)
  const selectionMode = selecting || selected.length > 0
  const allChecked = visible.length > 0 && visible.every((e) => picked.has(e.id))
  const clearSelection = () => {
    setPicked(new Set())
    setSelecting(false)
  }

  useEffect(() => {
    clearSelection()
    setPage(1)
  }, [view, activeId, filter, query])

  // Tandai dibaca hanya saat email baru dibuka, agar "tandai belum dibaca" tidak langsung dibatalkan.
  useEffect(() => {
    if (open && !open.read && user.prefs.markReadOnOpen) void actions.read([open.id], true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailId])

  // Satu kolom: detail mulai dari atas, kembali ke daftar di posisi semula.
  useLayoutEffect(() => {
    if (!split) window.scrollTo(0, emailId ? 0 : listScroll.current)
  }, [emailId, split])

  const fromList = !!(location.state as { fromList?: boolean } | null)?.fromList
  // Memakai riwayat agar tombol kembali di ponsel berperilaku wajar.
  const back = () => (fromList ? navigate(-1) : navigate(`/app/${view}`, { replace: true }))
  const openEmail = (e: Email) => {
    if (e.folder === 'drafts') {
      return compose({ draftId: e.id, addressId: e.addressId, to: e.to.join(', '), cc: e.cc.join(', '), bcc: e.bcc.join(', '), subject: e.subject, body: e.body, attachments: e.attachments })
    }
    if (!emailId) listScroll.current = window.scrollY
    navigate(`/app/${view}/${e.id}`, { state: { fromList: !emailId || fromList }, replace: !!emailId })
  }
  const toggle = (id: string) => {
    const next = new Set(picked)
    if (!next.delete(id)) next.add(id)
    setPicked(next)
    if (!next.size) setSelecting(false)
  }
  const bulk = async (run: () => void | Promise<unknown>) => {
    const result = await run()
    if (result !== false) clearSelection()
  }

  // Pintasan keyboard: j/k pindah, e arsip, s bintang, u belum dibaca, # hapus, c tulis, / cari.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (hasOverlay() || e.metaKey || e.ctrlKey || e.altKey || target.matches('input,textarea,select,[contenteditable="true"]')) return
      const index = list.findIndex((m) => m.id === emailId)
      const step = (n: number) => {
        const next = list[index < 0 ? 0 : Math.min(list.length - 1, Math.max(0, index + n))]
        if (!next || next.folder === 'drafts') return
        setPage(Math.floor(list.indexOf(next) / PAGE) + 1)
        openEmail(next)
      }
      if (e.key === '/') (e.preventDefault(), search.current?.focus())
      else if (e.key === 'c') (e.preventDefault(), compose())
      else if (e.key === 'j') step(1)
      else if (e.key === 'k') step(-1)
      else if (e.key === 'Escape' && emailId) back()
      else if (open) {
        if (e.key === 's') actions.star([open.id], !open.starred)
        if (e.key === 'u') actions.read([open.id], false)
        if (e.key === 'e') void actions.archive([open.id]).then((ok) => ok && back())
        if (e.key === '#') void (view === 'trash' ? actions.destroy([open.id]) : actions.trash([open.id])).then((ok) => ok && back())
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const showList = split || !emailId
  const showDetail = split || !!emailId

  // Aksi massal yang tersedia bergantung pada folder.
  const restorable = view === 'trash' || view === 'archive' || view === 'spam'
  const primaryBulk: SheetAction[] = [
    restorable
      ? { label: view === 'spam' ? 'Bukan spam' : 'Pulihkan', icon: view === 'spam' ? <ShieldCheck /> : <ArchiveRestore />, onClick: () => bulk(() => actions.restore(selected)) }
      : { label: 'Arsipkan', icon: <Archive />, onClick: () => bulk(() => actions.archive(selected)) },
    { label: view === 'trash' ? 'Hapus permanen' : 'Hapus', icon: <Trash2 />, danger: true, onClick: () => bulk(() => (view === 'trash' ? actions.destroy(selected) : actions.trash(selected))) },
  ]
  const moreBulk: SheetAction[] = [
    { label: 'Tandai dibaca', icon: <MailOpen />, onClick: () => bulk(() => actions.read(selected, true)) },
    { label: 'Tandai belum dibaca', icon: <Mail />, onClick: () => bulk(() => actions.read(selected, false)) },
    { label: 'Beri bintang', icon: <Star />, onClick: () => bulk(() => actions.star(selected, true)) },
    ...(view !== 'spam' && view !== 'trash' && view !== 'sent' && view !== 'drafts'
      ? [{ label: 'Pindahkan ke Spam', icon: <ShieldAlert />, onClick: () => bulk(() => actions.spam(selected)) }]
      : []),
  ]
  const iconAction = (a: SheetAction) => (
    <button key={a.label} type="button" className="icon-btn [&>svg]:size-4.5" aria-label={a.label} title={a.label} disabled={!selected.length} onClick={a.onClick}>{a.icon}</button>
  )

  const mobileHeader = (
    <div className="sticky top-13 z-20 flex h-12 items-center gap-0.5 border-b border-line bg-surface px-1.5">
      <h1 className="sr-only">{title}</h1>
      {selectionMode ? (
        <div role="toolbar" aria-label="Aksi massal" className="anim-fade flex flex-1 items-center gap-0.5">
          <button type="button" className="icon-btn" aria-label="Batalkan pilihan" onClick={clearSelection}><X className="size-5" /></button>
          <span className="flex-1 pl-1 text-[15px] font-bold tabular-nums">{selected.length} dipilih</span>
          <button type="button" className="icon-btn" aria-label="Pilih semua" onClick={() => setPicked(new Set(visible.map((e) => e.id)))}><CheckCheck className="size-4.5" /></button>
          {primaryBulk.map(iconAction)}
          <button type="button" className="icon-btn" aria-label="Aksi lainnya" disabled={!selected.length} onClick={() => setSheet('more')}><EllipsisVertical className="size-5" /></button>
        </div>
      ) : searching || query ? (
        <>
          <button type="button" className="icon-btn" aria-label="Tutup pencarian" onClick={() => (setQuery(''), setSearching(false))}><ArrowLeft className="size-5" /></button>
          <SearchInput autoFocus className="flex-1 pr-1.5" value={query} onChange={setQuery} placeholder="Cari pengirim, subjek, isi…" />
        </>
      ) : (
        <>
          <button type="button" className="flex h-10 items-center gap-1 rounded-lg pr-1 pl-2" aria-haspopup="dialog" aria-label={`Ganti folder, sekarang ${title}`} onClick={() => setSheet('folder')}>
            <span className="font-display text-xl font-extrabold">{title}</span>
            <ChevronDown className="size-4.5 text-muted" />
          </button>
          <span className="text-xs text-muted tabular-nums">{list.length}</span>
          <span className="flex-1" />
          <button type="button" className="icon-btn" aria-label="Cari email" onClick={() => setSearching(true)}><Search className="size-5" /></button>
          <button type="button" className="icon-btn" aria-label="Filter dan urutkan" onClick={() => setSheet('view')}>
            <SlidersHorizontal className="size-5" />
            {filter !== 'all' && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" />}
          </button>
        </>
      )}
    </div>
  )

  const desktopHeader = (
    <div className="space-y-2 border-b border-line px-3 py-2">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-extrabold">{title}</h1>
        <span className="text-xs text-muted tabular-nums">{list.length} email</span>
        <span className="flex-1" />
      </div>
      <SearchInput inputRef={search} value={query} onChange={setQuery} placeholder="Cari pengirim, subjek, isi…" />
      <div className="flex min-h-8.5 items-center gap-1">
        <label className="flex size-8 shrink-0 items-center justify-center" title="Pilih semua">
          <input
            type="checkbox"
            aria-label="Pilih semua di halaman ini"
            checked={allChecked}
            ref={(el) => void (el && (el.indeterminate = !allChecked && selected.length > 0))}
            onChange={() => setPicked(allChecked ? new Set() : new Set(visible.map((e) => e.id)))}
          />
        </label>
        {selected.length > 0 ? (
          <div role="toolbar" aria-label="Aksi massal" className="anim-fade flex min-w-0 flex-1 flex-wrap items-center">
            <span className="mr-1 text-xs font-bold">{selected.length}</span>
            {[...moreBulk.slice(0, 3), primaryBulk[0]!, ...moreBulk.slice(3), primaryBulk[1]!].map(iconAction)}
            <button type="button" className="icon-btn" aria-label="Batalkan pilihan" title="Batalkan pilihan" onClick={clearSelection}><X className="size-4" /></button>
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
            <FilterDropdown label="Filter" value={filter} options={[...FILTERS]} onChange={setFilter} icon={<Filter className="size-3.5" />} />
            <FilterDropdown label="Urutkan" value={sort} options={SORTS} onChange={setSort} icon={<ArrowDownUp className="size-3.5" />} />
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className={cx('flex min-h-0', split && 'h-[calc(100dvh-3.25rem)]')}>
      {showList && (
        <section aria-label={title} className={cx('flex min-w-0 flex-col bg-surface', split ? 'w-[23rem] shrink-0 border-r border-line xl:w-[26rem]' : 'flex-1')}>
          {mobile ? mobileHeader : desktopHeader}

          <div className={cx('min-h-0 flex-1', split && 'overflow-y-auto')}>
            {visible.length ? (
              <EmailList
                emails={visible} prefs={user.prefs} addresses={addresses} showMailbox={activeId === 'all'} selected={picked} selecting={selectionMode} activeId={emailId}
                onSelect={toggle} onOpen={openEmail} onStar={(e) => actions.star([e.id], !e.starred)}
              />
            ) : query || filter !== 'all' ? (
              <EmptyState icon={<SearchX />} title="Tidak ada yang cocok" hint="Coba kata lain atau ubah filternya." action={<button className="btn btn-outline" onClick={() => (setQuery(''), setFilter('all'), setSearching(false))}>Bersihkan pencarian</button>} />
            ) : (
              <EmptyState
                icon={<Inbox />}
                title={`${title} masih kosong`}
                hint={view === 'inbox' ? 'Email yang masuk ke alamat ini akan muncul di sini.' : view === 'starred' ? 'Tekan ikon bintang pada email penting.' : 'Belum ada email di folder ini.'}
                action={<button className="btn btn-primary" onClick={() => compose()}>Tulis email</button>}
              />
            )}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-center gap-2 border-t border-line px-3 py-1.5 text-xs text-muted tabular-nums md:justify-end">
              <button className="icon-btn" aria-label="Halaman sebelumnya" disabled={current === 1} onClick={() => (setPage(current - 1), window.scrollTo(0, 0))}><ChevronLeft className="size-4" /></button>
              Halaman {current} dari {pages}
              <button className="icon-btn" aria-label="Halaman berikutnya" disabled={current === pages} onClick={() => (setPage(current + 1), window.scrollTo(0, 0))}><ChevronRight className="size-4" /></button>
            </div>
          )}
        </section>
      )}

      {showDetail && (
        <div className="min-w-0 flex-1">
          {open ? (
            <EmailPreview key={open.id} email={open} mailbox={addresses.find((a) => a.id === open.addressId)} actions={actions} onBack={back} showBack={!split} />
          ) : emailId ? (
            <EmptyState icon={<SearchX />} title="Email tidak ditemukan" hint="Mungkin sudah dihapus." action={<button className="btn btn-primary" onClick={back}>Kembali ke {title}</button>} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center">
              <EmptyState icon={<MousePointerClick />} title="Pilih email untuk dibaca" hint="Pintasan: j dan k untuk pindah, e arsip, s bintang, c tulis, / cari." />
            </div>
          )}
        </div>
      )}

      <ActionSheet
        open={sheet === 'folder'}
        onClose={() => setSheet(null)}
        title="Folder"
        actions={FOLDERS.map((f) => ({ label: f.label, icon: f.icon, checked: f.view === view, badge: folderBadge(inBox, f.view), onClick: () => navigate(`/app/${f.view}`) }))}
      />
      <ActionSheet
        open={sheet === 'view'}
        onClose={() => setSheet(null)}
        title="Tampilan daftar"
        actions={[
          { label: 'Pilih beberapa email', icon: <ListChecks />, disabled: !visible.length, onClick: () => setSelecting(true) },
        ]}
      >
        <p className="mb-1.5 text-xs font-bold text-muted">Tampilkan</p>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)} className={cx('h-9 rounded-full border px-3.5 text-[13px] font-semibold', filter === f.value ? 'border-primary bg-primary text-white' : 'border-line')}>
              {f.label}
            </button>
          ))}
        </div>
        <p className="mb-1.5 text-xs font-bold text-muted">Urutkan</p>
        <Segmented full label="Urutkan" value={sort} onChange={setSort} options={SORTS} />
        <div className="my-3 border-t border-line" />
      </ActionSheet>
      <ActionSheet open={sheet === 'more'} onClose={() => setSheet(null)} title={`${selected.length} email dipilih`} actions={moreBulk} />
    </div>
  )
}
