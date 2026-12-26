import { useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AtSign, Bell, House, LayoutDashboard, LogOut, Mail, PanelLeftClose, PanelLeftOpen, Pencil, Settings, UserRound } from 'lucide-react'
import { backend } from '@backend'
import { AddressRail, AddressSwitcher } from '@/components/AddressSwitcher'
import { BottomNavigation } from '@/components/BottomNavigation'
import { Avatar, Logo } from '@/components/display'
import { Dropdown, MenuItem } from '@/components/Dropdown'
import { FOLDERS, folderBadge } from '@/components/folders'
import { NotificationBell } from '@/components/NotificationCenter'
import { PreviewSwitch } from '@/components/PreviewSwitch'
import { NavList, type NavItem } from '@/components/Sidebar'
import { ThemeMenu } from '@/components/ThemeSwitcher'
import { Topbar } from '@/components/Topbar'
import { ActiveAddressProvider, useActiveAddress } from '@/contexts/ActiveAddressContext'
import { ComposeProvider, useCompose } from '@/contexts/ComposeContext'
import { TopbarSlotContext } from '@/contexts/TopbarSlot'
import { useAction } from '@/hooks/useAction'
import { useCurrentUser } from '@/hooks/useCurrentUser'
import { useDb } from '@/hooks/useDb'
import { useIsMobile, useMediaQuery } from '@/hooks/useMediaQuery'
import { mailForUser } from '@/lib/mail'
import { prefs } from '@/lib/prefs'
import type { User } from '@/types'
import { cx } from '@/utils/format'

/** Gerbang sesi untuk area pengguna. Hanya mengatur tampilan; akses data diperiksa server. */
export function UserLayout() {
  const user = useCurrentUser()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return (
    <ActiveAddressProvider key={user.id} user={user}>
      <ComposeProvider>
        <Shell user={user} />
      </ComposeProvider>
    </ActiveAddressProvider>
  )
}

const PAGE_TITLES: Record<string, string> = { addresses: 'Alamat email', notifications: 'Notifikasi', settings: 'Pengaturan' }

function Shell({ user }: { user: User }) {
  const d = useDb()
  const compose = useCompose()
  const navigate = useNavigate()
  const run = useAction()
  const { pathname } = useLocation()
  const { activeId } = useActiveAddress()
  const mobile = useIsMobile()
  const tablet = useMediaQuery('(min-width: 768px) and (max-width: 1279px)')
  const [collapsedPref, setCollapsedPref] = useState(() => prefs.getSidebarCollapsed('user'))
  const [tabletOpen, setTabletOpen] = useState(false)
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const collapsed = tablet ? !tabletOpen : collapsedPref
  const section = pathname.split('/')[2] ?? ''
  const isMail = FOLDERS.some((f) => f.view === section)
  const readingMail = isMail && !!pathname.split('/')[3]

  const mail = mailForUser(d, user.id).filter((e) => activeId === 'all' || e.addressId === activeId)
  const unreadInbox = folderBadge(mail, 'inbox')
  const unreadNotices = d.notices.filter((n) => n.userId === user.id && !n.read).length

  const folders: NavItem[] = FOLDERS.map((f) => ({ to: `/app/${f.view}`, label: f.label, icon: f.icon, badge: folderBadge(mail, f.view) }))
  const account: NavItem[] = [
    { to: '/app/addresses', label: 'Alamat email', icon: <AtSign /> },
    { to: '/app/notifications', label: 'Notifikasi', icon: <Bell />, badge: unreadNotices },
    { to: '/app/settings', label: 'Pengaturan', icon: <Settings /> },
  ]
  const home: NavItem = { to: '/app', label: 'Dashboard', icon: <LayoutDashboard />, end: true }

  const logout = async () => {
    if (await run(() => backend.auth.logout(), 'Kamu sudah keluar.')) navigate('/login', { replace: true })
  }

  const toggleSidebar = () => {
    if (tablet) return setTabletOpen(!tabletOpen)
    prefs.setSidebarCollapsed('user', !collapsedPref)
    setCollapsedPref(!collapsedPref)
  }

  // Ponsel: satu topbar tanpa menu tersembunyi; navigasi ada di bilah bawah.
  const mobileTopbar = !readingMail && (
    <Topbar
      start={
        isMail ? <AddressSwitcher />
          : PAGE_TITLES[section] ? <p aria-hidden className="truncate pl-1 font-display text-lg font-extrabold">{PAGE_TITLES[section]}</p>
            : <span className="pl-1"><Logo settings={d.settings} /></span>
      }
    >
      <div ref={setSlot} className="flex items-center" />
      {section !== 'notifications' && (
        <Link to="/app/notifications" className="icon-btn" aria-label={`Notifikasi, ${unreadNotices} belum dibaca`}>
          <Bell className="size-5" />
          {unreadNotices > 0 && <span className="absolute top-1 right-1 min-w-4 rounded-full bg-danger-solid px-1 text-center text-[10px] leading-4 font-bold text-white">{unreadNotices > 9 ? '9+' : unreadNotices}</span>}
        </Link>
      )}
    </Topbar>
  )

  const desktopTopbar = (
    <Topbar
      start={
        <>
          <button className="icon-btn" aria-label={collapsed ? 'Lebarkan sidebar' : 'Perkecil sidebar'} aria-expanded={!collapsed} onClick={toggleSidebar}>
            {collapsed ? <PanelLeftOpen className="size-4.5" /> : <PanelLeftClose className="size-4.5" />}
          </button>
          <AddressSwitcher />
        </>
      }
    >
      <ThemeMenu />
      <NotificationBell ownerId={user.id} allHref="/app/notifications" />
      <Dropdown
        trigger={({ open, toggle }) => (
          <button className="ml-1 rounded-full" aria-label="Menu akun" aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
            <Avatar name={user.name} color={user.color} size={30} />
          </button>
        )}
      >
        {(close) => (
          <>
            <div className="px-2.5 py-1.5">
              <p className="truncate text-[13px] font-bold">{user.name}</p>
              <p className="truncate text-xs text-muted">@{user.username}</p>
            </div>
            <div className="my-1 border-t border-line" />
            <MenuItem icon={<UserRound className="size-4" />} onClick={() => (close(), navigate('/app/settings'))}>Pengaturan akun</MenuItem>
            <MenuItem icon={<LogOut className="size-4" />} danger onClick={logout}>Logout</MenuItem>
          </>
        )}
      </Dropdown>
    </Topbar>
  )

  const hasFab = mobile && !readingMail && isMail

  return (
    <div className="flex min-h-dvh">
      <aside className={cx('sticky top-0 hidden h-dvh shrink-0 overflow-y-auto border-r border-line bg-surface md:block', collapsed ? 'w-15' : 'w-60')}>
        <div className="flex min-h-full flex-col gap-3 p-2.5">
          <div className={cx('flex h-8 items-center', collapsed ? 'justify-center' : 'justify-between pl-1')}>
            <Logo settings={d.settings} hideName={collapsed} />
          </div>
          <button className={cx('btn btn-primary !h-10', collapsed && '!px-0')} aria-label="Tulis email" onClick={() => compose()}>
            <Pencil className="size-4" /> {!collapsed && 'Tulis email'}
          </button>
          <nav aria-label="Menu" className="space-y-3">
            <NavList items={[home]} collapsed={collapsed} />
            <NavList items={folders} collapsed={collapsed} />
            <div className="border-t border-line pt-3"><NavList items={account} collapsed={collapsed} /></div>
          </nav>
          {!collapsed && (
            <div className="border-t border-line pt-3">
              <p className="mb-1 px-2.5 text-xs font-bold text-muted">Alamat saya</p>
              <AddressRail onPick={() => !isMail && navigate('/app/inbox')} />
            </div>
          )}
          {!collapsed && <PreviewSwitch to="/admin" label="Buka Admin Panel" className="mt-auto text-muted" />}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {mobile ? mobileTopbar : desktopTopbar}
        <TopbarSlotContext.Provider value={slot}>
          <main
            key={section}
            className={cx(
              'anim-page min-w-0 flex-1',
              !isMail && 'mx-auto w-full max-w-6xl p-3 md:p-5',
              readingMail ? 'pb-0' : hasFab ? 'pb-36 md:pb-5' : 'pb-24 md:pb-5',
              isMail && 'md:!pb-0',
            )}
          >
            <Outlet />
          </main>
        </TopbarSlotContext.Provider>
      </div>

      {hasFab && (
        <button className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-2xl bg-primary text-white shadow-pop active:scale-95" aria-label="Tulis email" onClick={() => compose()}>
          <Pencil className="size-5.5" />
        </button>
      )}

      {!readingMail && (
        <BottomNavigation
          items={[
            { to: '/app', label: 'Beranda', icon: <House />, active: section === '' },
            { to: '/app/inbox', label: 'Email', icon: <Mail />, active: isMail, badge: unreadInbox },
            { to: '/app/addresses', label: 'Alamat', icon: <AtSign />, active: section === 'addresses' },
            { to: '/app/settings', label: 'Akun', icon: <UserRound />, active: section === 'settings' },
          ]}
        />
      )}
    </div>
  )
}
