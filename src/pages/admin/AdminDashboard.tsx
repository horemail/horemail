import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AtSign, Mails, UserCheck, UserPlus, Users, UserX } from 'lucide-react'
import { BarList, Chart, type Point } from '@/components/Charts'
import { Avatar, CompactStats, PageHeader, StatCard } from '@/components/display'
import { Segmented } from '@/components/form'
import { useDb } from '@/hooks/useDb'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { activityLabels } from '@/lib/activity'
import { timeAgo } from '@/utils/format'
import { ActivityStatusBadge } from './shared'

const DAY = 86_400_000

function cumulativeByMonth(dates: string[], months = 12): Point[] {
  const now = new Date()
  return Array.from({ length: months }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1)
    const end = +new Date(start.getFullYear(), start.getMonth() + 1, 1)
    return { label: start.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }), value: dates.filter((d) => +new Date(d) < end).length }
  })
}

export default function AdminDashboard() {
  const d = useDb()
  const navigate = useNavigate()
  const mobile = useIsMobile()
  const [chart, setChart] = useState<'users' | 'addresses' | 'daily' | 'hourly'>('users')
  const active = d.users.filter((u) => u.status === 'active').length
  const fresh = d.users.filter((u) => Date.now() - +new Date(u.createdAt) < 30 * DAY).length

  const events = [...d.activities.map((a) => a.at), ...d.emails.map((e) => e.date)]
  const today = new Date().setHours(0, 0, 0, 0)
  const daily: Point[] = Array.from({ length: 14 }, (_, i) => {
    const start = today - (13 - i) * DAY
    return {
      label: new Date(start).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
      value: events.filter((t) => +new Date(t) >= start && +new Date(t) < start + DAY).length,
    }
  })
  const hourly: Point[] = Array.from({ length: 12 }, (_, i) => ({
    label: `${String(i * 2).padStart(2, '0')}.00`,
    value: events.filter((t) => Math.floor(new Date(t).getHours() / 2) === i).length,
  }))
  const perUser = d.users
    .map((u) => ({ label: u.name, value: d.addresses.filter((a) => a.userId === u.id).length }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)

  const stats = [
    { label: 'Total pengguna', value: d.users.length, icon: <Users />, color: 'var(--primary-ink)', to: '/admin/users' },
    { label: 'Alamat email', value: d.addresses.length, icon: <AtSign />, color: 'var(--blue)', to: '/admin/addresses' },
    { label: 'Email tersimpan', value: d.emails.length, icon: <Mails />, color: 'var(--cyan)', to: '/admin/emails' },
    { label: 'Aktif', value: active, icon: <UserCheck />, color: 'var(--success)', to: '/admin/users?status=active' },
    { label: 'Nonaktif', value: d.users.length - active, icon: <UserX />, color: 'var(--danger)', to: '/admin/users?status=inactive' },
    { label: 'Baru (30 hari)', value: fresh, icon: <UserPlus />, color: 'var(--warning)', to: '/admin/users' },
  ]

  const panel = (title: string, note: string, body: React.ReactNode) => (
    <section className="panel min-w-0 p-3">
      <h2 className="text-sm font-bold">{title}</h2>
      <p className="mb-2 text-xs text-muted">{note}</p>
      {body}
    </section>
  )

  const charts = [
    { id: 'users' as const, tab: 'Pengguna', title: 'Pertumbuhan pengguna', note: 'Total akun per bulan', body: <Chart type="area" label="Pertumbuhan pengguna" color="var(--primary-ink)" data={cumulativeByMonth(d.users.map((u) => u.createdAt))} /> },
    { id: 'addresses' as const, tab: 'Alamat', title: 'Jumlah alamat email', note: 'Total alamat per bulan', body: <Chart type="area" label="Jumlah alamat email" color="var(--cyan)" data={cumulativeByMonth(d.addresses.map((a) => a.createdAt))} /> },
    { id: 'daily' as const, tab: 'Aktivitas', title: 'Aktivitas pengguna', note: 'Log dan email, 14 hari terakhir', body: <Chart type="bar" label="Aktivitas 14 hari" color="var(--blue)" data={daily} /> },
    { id: 'hourly' as const, tab: 'Per jam', title: 'Tren menurut jam', note: 'Sebaran seluruh aktivitas dalam sehari', body: <Chart type="bar" label="Aktivitas per dua jam" color="var(--primary)" data={hourly} /> },
  ]
  const shownChart = charts.find((c) => c.id === chart)!

  return (
    <div className="space-y-3">
      <PageHeader title="Dashboard" description="Ringkasan platform." />
      {mobile ? (
        <>
          <CompactStats items={stats.map((s) => ({ label: s.label, value: s.value, onClick: () => navigate(s.to) }))} />
          {/* Ponsel: satu grafik, dipilih lewat tab. */}
          <section className="panel min-w-0 p-3">
            <Segmented full label="Grafik" value={chart} onChange={setChart} options={charts.map((c) => ({ value: c.id, label: c.tab }))} />
            <h2 className="mt-3 text-sm font-bold">{shownChart.title}</h2>
            <p className="mb-2 text-xs text-muted">{shownChart.note}</p>
            <div key={chart}>{shownChart.body}</div>
          </section>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
            {stats.map((s) => <StatCard key={s.label} {...s} onClick={() => navigate(s.to)} />)}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {charts.map((c) => <div key={c.id} className="contents">{panel(c.title, c.note, c.body)}</div>)}
          </div>
        </>
      )}
      <div className="grid gap-3 xl:grid-cols-[1fr_2.2fr]">
        {panel('Alamat terbanyak', `Batas saat ini ${d.settings.maxAddresses} per pengguna`, <BarList items={perUser} color="var(--primary)" />)}
        <section className="panel min-w-0 overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <h2 className="text-sm font-bold">Aktivitas terbaru</h2>
            <Link to="/admin/activity" className="link text-xs">Lihat semua log</Link>
          </div>
          <ul className="divide-y divide-line">
              {d.activities.slice(0, mobile ? 5 : 8).map((a) => (
                <li key={a.id} className="flex items-center gap-2.5 px-3 py-2">
                  <Avatar name={a.actorName} color={d.users.find((u) => u.id === a.userId)?.color ?? 0} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px]"><b>{a.actorName}</b> <span className="text-muted">· {activityLabels[a.type]}</span></span>
                    <span className="block truncate text-xs text-muted">{a.description}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    {(!mobile || a.status !== 'success') && <ActivityStatusBadge status={a.status} />}
                    <time className="text-[11px] text-muted">{timeAgo(a.at)}</time>
                  </span>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
