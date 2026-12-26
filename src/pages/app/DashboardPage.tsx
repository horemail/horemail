import { Link, useNavigate } from 'react-router-dom'
import { AtSign, FileText, Inbox, MailOpen, Pencil, Plus, Send, Settings, Star, Settings2 } from 'lucide-react'
import { Avatar, Badge, CompactStats, Dot, EmptyState, StatCard } from '@/components/display'
import { SlotMeter } from '@/components/SlotMeter'
import { useActiveAddress } from '@/contexts/ActiveAddressContext'
import { useCompose } from '@/contexts/ComposeContext'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { activityLabels } from '@/lib/activity'
import { inView, mailForUser, unreadByAddress } from '@/lib/mail'
import { cx, formatDate, formatShort, greeting, timeAgo } from '@/utils/format'

export default function DashboardPage() {
  const d = useDb()
  const user = useCurrentUser()!
  const { addresses, setActive } = useActiveAddress()
  const compose = useCompose()
  const navigate = useNavigate()
  const mobile = useIsMobile()

  const mail = mailForUser(d, user.id)
  const inbox = mail.filter((e) => e.folder === 'inbox')
  const unread = unreadByAddress(d)
  const primary = addresses.find((a) => a.id === user.primaryAddressId)!
  const full = addresses.length >= d.settings.maxAddresses
  const activities = d.activities.filter((a) => a.userId === user.id).slice(0, mobile ? 3 : 6)
  const latest = [...inbox].sort((a, b) => b.date.localeCompare(a.date)).slice(0, mobile ? 4 : 5)
  // Ponsel: cukup beberapa alamat, yang punya email baru lebih dulu.
  const boxes = mobile ? [...addresses].sort((a, b) => (unread.get(b.id) ?? 0) - (unread.get(a.id) ?? 0)).slice(0, 4) : addresses

  const openBox = (id: string) => {
    setActive(id)
    navigate('/app/inbox')
  }
  const go = (path: string) => () => (setActive('all'), navigate(path))

  const stats = [
    { label: 'Alamat email', value: addresses.length, icon: <AtSign />, color: 'var(--primary-ink)', to: '/app/addresses' },
    { label: 'Email masuk', value: inbox.length, icon: <Inbox />, color: 'var(--blue)', to: '/app/inbox' },
    { label: 'Belum dibaca', value: inbox.filter((e) => !e.read).length, icon: <MailOpen />, color: 'var(--danger)', to: '/app/inbox' },
    { label: 'Berbintang', value: mail.filter((e) => inView(e, 'starred')).length, icon: <Star />, color: 'var(--warning)', to: '/app/starred' },
    { label: 'Terkirim', value: mail.filter((e) => e.folder === 'sent').length, icon: <Send />, color: 'var(--success)', to: '/app/sent' },
    { label: 'Draft', value: mail.filter((e) => e.folder === 'drafts').length, icon: <FileText />, color: 'var(--cyan)', to: '/app/drafts' },
  ]

  const actions = [
    { label: 'Buka Inbox', icon: <Inbox />, run: go('/app/inbox') },
    { label: 'Tulis Email', icon: <Pencil />, run: () => compose() },
    { label: 'Tambah Alamat', icon: <Plus />, run: () => navigate('/app/addresses?tambah=1'), disabled: full },
    { label: 'Kelola Alamat', icon: <Settings2 />, run: () => navigate('/app/addresses') },
    { label: 'Pengaturan Akun', icon: <Settings />, run: () => navigate('/app/settings') },
  ]

  return (
    <div className="space-y-3">
      {mobile ? (
        <header className="px-1 pt-1">
          <h1 className="text-[22px] leading-tight font-extrabold">{greeting()}, {user.name.split(' ')[0]}</h1>
          <p className="truncate text-[13px] text-muted">{primary.email}</p>
        </header>
      ) : (
      <header className="flex flex-wrap items-center gap-3">
        <Avatar name={user.name} color={user.color} size={44} />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-extrabold md:text-2xl">{greeting()}, {user.name.split(' ')[0]}</h1>
          <p className="truncate text-[13px] text-muted">{primary.email} · bergabung {formatDate(user.createdAt)}</p>
        </div>
        <Badge tone="success">Akun aktif</Badge>
      </header>
      )}

      {mobile ? (
        <div className="grid grid-cols-5 gap-1" role="group" aria-label="Aksi cepat">
          {actions.map((a, i) => (
            <button key={a.label} className="flex flex-col items-center gap-1.5 text-center text-[11px] leading-tight font-semibold disabled:opacity-40" disabled={a.disabled} onClick={a.run}>
              <span className={cx('flex size-12 items-center justify-center rounded-2xl [&>svg]:size-5', i === 1 ? 'bg-primary text-white' : 'border border-line bg-surface text-primary-ink')}>{a.icon}</span>
              {a.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2" aria-label="Aksi cepat">
          {actions.map((a, i) => (
            <button key={a.label} className={cx('btn [&>svg]:size-4', i === 1 ? 'btn-primary' : 'btn-outline')} disabled={a.disabled} title={a.disabled ? 'Batas alamat tercapai' : undefined} onClick={a.run}>
              {a.icon}{a.label}
            </button>
          ))}
        </div>
      )}

      {mobile ? (
        <CompactStats items={stats.map((s) => ({ label: s.label, value: s.value, onClick: go(s.to) }))} />
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {stats.map((s) => <StatCard key={s.label} {...s} onClick={go(s.to)} />)}
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
        <section className="panel min-w-0 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Kotak surat saya</h2>
            <Link to="/app/addresses" className="link text-xs">Kelola</Link>
          </div>
          <SlotMeter addresses={addresses} max={d.settings.maxAddresses} onEmptyClick={() => navigate('/app/addresses?tambah=1')} onPick={(a) => openBox(a.id)} />
          <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto border-t border-line">
            {boxes.map((a) => (
              <li key={a.id}>
                <button className="flex w-full items-center gap-2.5 rounded-md px-1 py-1.5 text-left hover:bg-surface-2 max-md:py-2.5" onClick={() => openBox(a.id)}>
                  <Dot color={a.color} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{a.displayName}</span>
                    <span className="block truncate text-xs text-muted">{a.email}</span>
                  </span>
                  {a.id === primary.id && <Badge tone="primary">Utama</Badge>}
                  <span className="w-16 shrink-0 text-right text-xs text-muted tabular-nums">
                    {unread.get(a.id) ? <b className="text-primary-ink">{unread.get(a.id)} baru</b> : `${inbox.filter((e) => e.addressId === a.id).length} email`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {boxes.length < addresses.length && <Link to="/app/addresses" className="link -mb-1 block pt-2.5 text-center text-[13px]">Lihat semua {addresses.length} alamat</Link>}
        </section>

        <div className="min-w-0 space-y-3">
          <section className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <h2 className="text-sm font-bold">Email terbaru</h2>
              <Link to="/app/inbox" className="link text-xs" onClick={() => setActive('all')}>Buka Inbox</Link>
            </div>
            {latest.length ? (
              <ul className="divide-y divide-line">
                {latest.map((e) => (
                  <li key={e.id}>
                    <Link to={`/app/inbox/${e.id}`} onClick={() => setActive('all')} className="flex items-center gap-2.5 px-3 py-2 hover:bg-surface-2">
                      <Dot color={addresses.find((a) => a.id === e.addressId)?.color ?? 0} />
                      <span className="min-w-0 flex-1">
                        <span className={cx('block truncate text-[13px]', !e.read && 'font-extrabold')}>{e.subject}</span>
                        <span className="block truncate text-xs text-muted">{e.fromName}</span>
                      </span>
                      <time className="shrink-0 text-[11px] text-muted">{formatShort(e.date)}</time>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={<Inbox />} title="Belum ada email masuk" />}
          </section>

          <section className="panel p-3">
            <h2 className="mb-2 text-sm font-bold">Aktivitas terbaru</h2>
            {activities.length ? (
              <ol className="space-y-2">
                {activities.map((a) => (
                  <li key={a.id} className="flex items-start gap-2 text-[13px]">
                    <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', a.status === 'success' ? 'bg-emerald-500' : a.status === 'warning' ? 'bg-amber-500' : 'bg-danger-solid')} aria-label={a.status} />
                    <span className="min-w-0 flex-1 break-words"><b className="font-semibold">{activityLabels[a.type]}.</b> <span className="text-muted">{a.description}</span></span>
                    <time className="shrink-0 text-[11px] text-muted">{timeAgo(a.at)}</time>
                  </li>
                ))}
              </ol>
            ) : <p className="text-[13px] text-muted">Belum ada aktivitas.</p>}
          </section>
        </div>
      </div>
    </div>
  )
}
