import { useState, type ComponentType, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Menu, MoreHorizontal, X, ExternalLink } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Logo'
import { cx } from '../components/ui'

export type NavItem = { to: string; label: string; icon: ComponentType<{ className?: string }>; end?: boolean; info?: ReactNode }

export default function DashboardLayout({ nav, area, bottomNav = [] }: { nav: NavItem[]; area: 'admin' | 'user'; bottomNav?: NavItem[] }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const doLogout = async () => { await logout(); navigate('/login') }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Link to="/"><Logo light={area === 'admin'} /></Link>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className={area === 'admin' ? 'text-white' : ''} /></button>
      </div>
      {area === 'admin' && <p className="px-5 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Admin panel</p>}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {nav.map(({ to, label, icon: Icon, end, info }) => (
          <div key={to} className="relative">
            <NavLink to={to} end={end} onClick={() => setOpen(false)}
              className={({ isActive }) => cx('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition', info ? 'pr-10' : false,
                area === 'admin'
                  ? (isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white')
                  : (isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'))}>
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
            {info && <span className="absolute right-2 top-1/2 -translate-y-1/2">{info}</span>}
          </div>
        ))}
      </nav>
      <div className={cx('border-t p-4', area === 'admin' ? 'border-white/10' : 'border-slate-200')}>
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">{user?.name?.[0]?.toUpperCase()}</div>
          <div className="min-w-0">
            <p className={cx('truncate text-sm font-medium', area === 'admin' ? 'text-white' : 'text-slate-900')}>{user?.name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
        </div>
        <button onClick={doLogout} className={cx('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm', area === 'admin' ? 'text-slate-300 hover:bg-white/5' : 'text-slate-600 hover:bg-slate-100')}>
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className={cx('fixed inset-y-0 left-0 z-50 w-64 transform border-r transition lg:translate-x-0',
        area === 'admin' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white', open ? 'translate-x-0' : '-translate-x-full')}>
        {sidebar}
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          {bottomNav.length > 0 ? <span className="w-6" /> : <button onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>}
          <Logo />
          <span className="w-6" />
        </header>
        {area === 'admin' && (
          <div className="hidden justify-end border-b border-slate-200 bg-white px-8 py-2 lg:flex">
            <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800">View website <ExternalLink className="h-3 w-3" /></Link>
          </div>
        )}
        <main className={cx('mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8', bottomNav.length > 0 && 'pb-24')}><Outlet /></main>
      </div>
      {bottomNav.length > 0 && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Quick navigation">
          <div className="flex">
            {bottomNav.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) => cx('flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition',
                  isActive ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800')}>
                <Icon className="h-5 w-5" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
            <button onClick={() => setOpen(true)} aria-label="More menu"
              className={cx('flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition', open ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800')}>
              <MoreHorizontal className="h-5 w-5" />
              <span>More</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  )
}
