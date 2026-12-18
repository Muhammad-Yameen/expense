import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { homeFor, useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Logo'
import { cx } from '../components/ui'
import { usePolicies } from '../lib/hooks'

const links = [['/', 'Home'], ['/pricing', 'Pricing'], ['/about', 'About'], ['/contact', 'Contact']]

export default function PublicLayout() {
  const { user } = useAuth()
  const { data: policies } = usePolicies()
  const [open, setOpen] = useState(false)
  const navCls = ({ isActive }: { isActive: boolean }) => cx('text-sm font-medium transition', isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900')

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/"><Logo /></Link>
          <nav className="hidden items-center gap-8 md:flex">
            {links.map(([to, label]) => <NavLink key={to} to={to} end className={navCls}>{label}</NavLink>)}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link to={homeFor(user)} className="rounded-full bg-gradient-to-r from-brand-600 to-violet-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-brand-600/25 transition hover:shadow-lg hover:shadow-brand-600/30">Go to dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-slate-700 hover:text-slate-900">Log in</Link>
                <Link to="/register" className="rounded-full bg-gradient-to-r from-brand-600 to-violet-600 px-4 py-2 text-sm font-medium text-white shadow-md shadow-brand-600/25 transition hover:shadow-lg hover:shadow-brand-600/30">Get started free</Link>
              </>
            )}
          </div>
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </div>
        {open && (
          <div className="border-t border-slate-100 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {links.map(([to, label]) => <NavLink key={to} to={to} end className={navCls} onClick={() => setOpen(false)}>{label}</NavLink>)}
              <hr className="border-slate-100" />
              {user ? <Link to={homeFor(user)} className="font-medium text-brand-700">Go to dashboard</Link> : (
                <>
                  <Link to="/login" className="text-sm font-medium">Log in</Link>
                  <Link to="/register" className="rounded-lg bg-brand-700 px-4 py-2 text-center text-sm font-medium text-white">Get started free</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-slate-100 bg-slate-50">
        <div className={cx('mx-auto grid max-w-6xl gap-8 px-4 py-12', policies?.length ? 'md:grid-cols-5' : 'md:grid-cols-4')}>
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-slate-500">A calm, simple place to track daily spending, money you lend and borrow, and the salary you are owed.</p>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold">Product</p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/pricing">Pricing</Link></li><li><Link to="/register">Create account</Link></li><li><Link to="/login">Log in</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold">Company</p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/about">About</Link></li><li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>
          {!!policies?.length && (
            <div>
              <p className="mb-3 text-sm font-semibold">Legal</p>
              <ul className="space-y-2 text-sm text-slate-600">
                {policies.map((p) => <li key={p.slug}><Link to={`/legal/${p.slug}`}>{p.title}</Link></li>)}
              </ul>
            </div>
          )}
        </div>
        <p className="border-t border-slate-200 py-5 text-center text-xs text-slate-500">© {new Date().getFullYear()} Cash Track. All rights reserved.</p>
      </footer>
    </div>
  )
}
