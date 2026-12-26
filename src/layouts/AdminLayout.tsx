import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Activity, AtSign, LayoutDashboard, Mails, Menu, PanelLeftClose, PanelLeftOpen, Settings, Users, ChevronRight } from 'lucide-react'
import { Badge, Logo } from '@/components/display'
import { Drawer } from '@/components/Modal'
import { NotificationBell } from '@/components/NotificationCenter'
import { PreviewSwitch } from '@/components/PreviewSwitch'
import { NavList, type NavItem } from '@/components/Sidebar'
import { ThemeMenu } from '@/components/ThemeSwitcher'
import { Topbar } from '@/components/Topbar'
import { useBackendState } from '@/hooks/useDb'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { prefs } from '@/lib/prefs'
import { cx } from '@/utils/format'

const NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard />, end: true },
  { to: '/admin/users', label: 'Pengguna', icon: <Users /> },
  { to: '/admin/addresses', label: 'Alamat email', icon: <AtSign /> },
  { to: '/admin/emails', label: 'Data email', icon: <Mails /> },
  { to: '/admin/activity', label: 'Log aktivitas', icon: <Activity /> },
  { to: '/admin/settings', label: 'Pengaturan', icon: <Settings /> },
]

/**
 * Tanpa login internal: /admin/* dilindungi Cloudflare Access, dan setiap endpoint /api/admin/*
 * wajib memverifikasi identitas Access di server.
 */
export function AdminLayout() {
  const { data: d, adminEmail } = useBackendState()
  const { pathname } = useLocation()
  const tablet = useMediaQuery('(min-width: 768px) and (max-width: 1279px)')
  const [pref, setPref] = useState(() => prefs.getSidebarCollapsed('admin'))
  const [tabletOpen, setTabletOpen] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const collapsed = tablet ? !tabletOpen : pref
  const page = [...NAV].reverse().find((n) => pathname === n.to || (!n.end && pathname.startsWith(n.to))) ?? NAV[0]!
  const detail = pathname.startsWith('/admin/users/') ? d.users.find((u) => u.id === pathname.split('/')[3])?.name : undefined

  useEffect(() => setDrawer(false), [pathname])
  useEffect(() => {
    document.title = `${page.label} · ${d.settings.platformName} Admin`
  }, [page.label, d.settings.platformName])

  const toggle = () => {
    if (tablet) return setTabletOpen(!tabletOpen)
    prefs.setSidebarCollapsed('admin', !pref)
    setPref(!pref)
  }

  const sidebar = (mini: boolean) => (
    <div className="flex min-h-full flex-col gap-3 bg-[#0e1033] p-2.5 text-white">
      <div className={cx('flex h-8 items-center gap-2', mini && 'justify-center')}>
        <Logo settings={d.settings} hideName={mini} onDark />
        {!mini && <Badge tone="lime">Admin</Badge>}
      </div>
      <nav aria-label="Menu admin"><NavList items={NAV} collapsed={mini} tone="admin" onNavigate={() => setDrawer(false)} /></nav>
      <div className="mt-auto">
        {!mini && <PreviewSwitch to="/app" label="Buka aplikasi pengguna" className="text-[#b9bce6]" />}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-dvh">
      <aside className={cx('sticky top-0 hidden h-dvh shrink-0 overflow-y-auto bg-[#0e1033] md:block dark:border-r dark:border-line', collapsed ? 'w-15' : 'w-56')}>{sidebar(collapsed)}</aside>
      <Drawer open={drawer} onClose={() => setDrawer(false)} side="left" label="Menu admin">{sidebar(false)}</Drawer>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          start={
            <>
              <button className="icon-btn md:hidden" aria-label="Buka menu admin" onClick={() => setDrawer(true)}><Menu className="size-5" /></button>
              <button className="icon-btn !hidden md:!inline-flex" aria-label={collapsed ? 'Lebarkan sidebar' : 'Perkecil sidebar'} aria-expanded={!collapsed} onClick={toggle}>
                {collapsed ? <PanelLeftOpen className="size-4.5" /> : <PanelLeftClose className="size-4.5" />}
              </button>
              <nav aria-label="Breadcrumb" className="min-w-0">
                <ol className="flex items-center gap-1 text-[13px] whitespace-nowrap">
                  <li className="text-muted max-md:hidden"><Link to="/admin" className="hover:text-ink">Admin</Link></li>
                  <li aria-hidden className="max-md:hidden"><ChevronRight className="size-3.5 text-muted" /></li>
                  <li className={cx('font-bold max-md:text-base', detail && 'font-medium text-muted max-md:hidden')}>{detail ? <Link to={page.to}>{page.label}</Link> : page.label}</li>
                  {detail && <><li aria-hidden className="max-md:hidden"><ChevronRight className="size-3.5 text-muted" /></li><li className="truncate font-bold">{detail}</li></>}
                </ol>
              </nav>
            </>
          }
        >
          <span className="max-md:hidden"><ThemeMenu /></span>
          <NotificationBell ownerId="admin" />
          {adminEmail && <span className="ml-2 max-w-52 truncate text-xs font-semibold max-md:hidden">{adminEmail}</span>}
        </Topbar>
        <main key={page.to} className="anim-page mx-auto w-full max-w-7xl min-w-0 flex-1 p-3 md:p-5"><Outlet /></main>
      </div>
    </div>
  )
}
