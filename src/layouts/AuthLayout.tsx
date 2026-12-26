import type { ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PreviewSwitch } from '@/components/PreviewSwitch'
import { Logo, MAILBOX_COLORS } from '@/components/display'
import { ThemeMenu } from '@/components/ThemeSwitcher'
import { useDb } from '@/hooks/useDb'
import { DOMAIN } from '@/shared/config'

const PIGEONHOLES = ['kamu', 'kerja', 'toko', 'belanja', 'kuliah', 'hobi', 'keluarga', 'tagihan', 'promo']

export function AuthLayout() {
  const { settings } = useDb()
  const { pathname } = useLocation()
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#3b14c9] p-10 text-white lg:flex dark:bg-[#1c1160]">
        <Logo settings={settings} size={34} onDark />
        <div>
          <h2 className="max-w-md text-[2.6rem] leading-[1.08] font-extrabold">Satu akun, {settings.maxAddresses} kotak surat.</h2>
          <p className="mt-3 max-w-sm text-sm text-white/75">{settings.description} Setiap alamat punya inbox sendiri, jadi urusan kerja, toko, dan keluarga tidak bercampur.</p>
          <ul className="mt-7 grid max-w-md grid-cols-3 gap-2" aria-label="Contoh nama alamat">
            {PIGEONHOLES.map((name, i) => (
              <li key={name} className="rounded-xl border border-white/15 bg-white/8 p-2.5">
                <span className="block h-1.5 w-7 rounded-full" style={{ background: i === 0 ? 'var(--lime)' : i % 3 === 1 ? '#3fe0f0' : MAILBOX_COLORS[(i + 1) % 8] }} />
                <span className="mt-4 block truncate text-xs font-bold">{name}@</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/60">{DOMAIN}</p>
      </aside>
      <main className="flex flex-col px-5 py-4">
        <div className="flex items-center justify-between">
          <span className="lg:invisible"><Logo settings={settings} /></span>
          <ThemeMenu />
        </div>
        <div className="flex flex-1 items-center justify-center py-6">
          <div key={pathname} className="anim-page w-full max-w-sm">
            <Outlet />
            <PreviewSwitch to="/admin" label="Buka Admin Panel" className="mt-4 justify-center text-muted" />
          </div>
        </div>
      </main>
    </div>
  )
}

export function AuthHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-1 text-[13px] text-muted">{children}</p>
    </header>
  )
}
