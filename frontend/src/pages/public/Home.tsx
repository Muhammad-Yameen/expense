import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeftRight, ArrowRight, ArrowUpRight, Bell, Briefcase, Check, CreditCard,
  Globe2, PieChart, Receipt, ShieldCheck, Smartphone, Sparkles, TrendingDown, TrendingUp, Wallet, Zap,
} from 'lucide-react'
import { useSeo } from '../../lib/useSeo'

const features = [
  { icon: Receipt, title: 'Everyday spending', text: 'Capture expenses in seconds and see exactly where your money goes.', tone: 'from-brand-500 to-violet-500' },
  { icon: ArrowLeftRight, title: 'Money both ways', text: 'Keep track of what you owe and what friends owe you, down to every repayment.', tone: 'from-sky-500 to-brand-500' },
  { icon: Briefcase, title: 'Salary, made clear', text: 'Know what is expected, what has arrived, and what is still on the way.', tone: 'from-violet-500 to-fuchsia-500' },
  { icon: CreditCard, title: 'Cards without surprises', text: 'See unpaid balances for each card and stay ahead of your next bill.', tone: 'from-rose-500 to-orange-400' },
  { icon: Globe2, title: 'Currencies kept separate', text: 'Track each record in its own currency—no confusing mixed totals.', tone: 'from-cyan-500 to-sky-500' },
  { icon: PieChart, title: 'A clearer picture', text: 'Understand your month with simple, useful reports by category.', tone: 'from-amber-400 to-rose-500' },
]

const transactions = [
  { icon: '🛒', label: 'Groceries', date: 'Today, 10:42 AM', amount: '-$ 4,500', color: 'bg-amber-50' },
  { icon: '🚗', label: 'Fuel', date: 'Yesterday', amount: '-$ 6,000', color: 'bg-sky-50' },
  { icon: '💡', label: 'Electricity bill', date: 'Dec 18', amount: '-$ 8,200', color: 'bg-violet-50' },
]

const bars = [38, 62, 45, 80, 56, 92, 70]

const highlights = [
  { icon: Zap, label: 'Add an entry in seconds' },
  { icon: ShieldCheck, label: 'Private by design' },
  { icon: Smartphone, label: 'Phone & desktop ready' },
  { icon: Globe2, label: 'Multi-currency' },
]

const steps = [
  ['01', 'Set up your space', 'Create your account and start with practical categories and payment methods.'],
  ['02', 'Add things as they happen', 'Record spending, income, a loan or a salary payment in just a few taps.'],
  ['03', 'Feel more in control', 'Check your dashboard for what came in, what went out and what is still due.'],
]

export default function Home() {
  const pageRef = useRef<HTMLElement>(null)

  useSeo('home', 'Expense Manager — Track expenses, debts and salary')

  useEffect(() => {
    const elements = pageRef.current?.querySelectorAll<HTMLElement>('.scroll-reveal')
    if (!elements?.length) return

    if (typeof IntersectionObserver === 'undefined') {
      elements.forEach((element) => element.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12 })

    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [])

  return (
    <article ref={pageRef} className="overflow-x-clip">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-brand-50/80 via-white to-white">
        <div className="bg-grid pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]" />
        <div className="pointer-events-none absolute -right-32 -top-40 -z-10 h-[36rem] w-[36rem] rounded-full bg-brand-300/40 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 top-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-violet-300/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-fuchsia-200/30 blur-3xl" />

        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pb-20 pt-14 sm:px-6 md:grid-cols-[1fr_0.95fr] md:gap-10 md:pb-28 md:pt-24">
          <div className="scroll-reveal">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 py-1 pl-1 pr-3.5 text-xs font-semibold text-brand-800 shadow-sm backdrop-blur">
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand-600 to-violet-600 px-2.5 py-1 text-white"><Sparkles className="h-3 w-3" /> New</span>
              A little more clarity, every day
            </span>
            <h1 className="mt-7 max-w-xl text-5xl font-bold leading-[1.05] tracking-[-0.045em] text-slate-950 sm:text-6xl lg:text-[4.25rem]">
              Your money,{' '}
              <span className="bg-gradient-to-r from-brand-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">in a better place.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
              Expenses, income, debts and salary—together in one calm, clear space. Know where you stand without the spreadsheet shuffle.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/register" className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-brand-600/30 transition hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-brand-600/40">
                Start for free <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link to="/pricing" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:border-brand-200 hover:text-brand-700">
                Explore plans <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-600" /> Private by design</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-brand-600" /> Free to get started</span>
            </div>
          </div>

          {/* Product mock */}
          <div className="scroll-reveal relative mx-auto w-full max-w-[510px] [transition-delay:120ms]">
            <div className="absolute inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-500 via-violet-500 to-fuchsia-500 opacity-30 blur-2xl" />

            <div className="animate-float absolute -left-6 -top-8 z-10 hidden rounded-2xl border border-white/70 bg-white/90 p-3.5 shadow-xl shadow-brand-900/10 backdrop-blur sm:block">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-md shadow-emerald-500/30"><TrendingUp className="h-5 w-5" /></span>
                <div><p className="text-xs text-slate-500">Monthly savings</p><p className="mt-0.5 text-sm font-semibold text-slate-900">+12.4% vs last month</p></div>
              </div>
            </div>
            <div className="animate-float-delayed absolute -right-5 bottom-16 z-10 hidden rounded-2xl border border-white/70 bg-white/90 px-4 py-3 shadow-xl shadow-brand-900/10 backdrop-blur sm:block">
              <div className="flex items-center gap-2 text-xs text-slate-500"><Bell className="h-3.5 w-3.5 text-brand-600" /> Salary received</div>
              <p className="mt-1 text-lg font-semibold text-slate-900">67% <span className="text-sm font-normal text-slate-500">this month</span></p>
              <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-brand-100"><div className="h-full w-2/3 rounded-full bg-gradient-to-r from-brand-500 to-violet-500" /></div>
            </div>

            <div className="rounded-[1.75rem] border border-white/80 bg-white/70 p-3 shadow-2xl shadow-brand-900/15 ring-1 ring-slate-900/5 backdrop-blur-xl sm:p-4">
              <div className="rounded-[1.35rem] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Your overview</p>
                    <p className="mt-1 text-xs text-slate-500">A snapshot of your finances</p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">December ⌄</span>
                </div>

                <div className="relative mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-violet-700 p-5 text-white">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10" />
                  <div className="pointer-events-none absolute -bottom-16 right-10 h-32 w-32 rounded-full bg-fuchsia-400/20 blur-xl" />
                  <div className="relative flex items-start justify-between">
                    <div><p className="text-sm text-brand-100">Available balance</p><p className="mt-2 text-3xl font-semibold tracking-tight">$ 108,700</p></div>
                    <span className="rounded-xl bg-white/15 p-2.5 backdrop-blur"><Wallet className="h-5 w-5" /></span>
                  </div>
                  <div className="relative mt-5 flex h-14 items-end gap-1.5">
                    {bars.map((h, i) => (
                      <div key={i} className={`flex-1 rounded-t-md ${i === bars.length - 2 ? 'bg-white' : 'bg-white/25'}`} style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500"><TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> Income</p>
                    <p className="mt-1.5 text-lg font-semibold text-slate-900">$ 165,000</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-emerald-100"><div className="h-full w-3/4 rounded-full bg-emerald-500" /></div>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500"><TrendingDown className="h-3.5 w-3.5 text-rose-500" /> Spent</p>
                    <p className="mt-1.5 text-lg font-semibold text-slate-900">$ 42,300</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rose-100"><div className="h-full w-2/5 rounded-full bg-rose-400" /></div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold text-slate-900">Recent activity</p><span className="text-xs font-medium text-brand-600">See all</span></div>
                  <div className="space-y-0.5">
                    {transactions.map((transaction) => (
                      <div key={transaction.label} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${transaction.color}`}>{transaction.icon}</span>
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-800">{transaction.label}</p><p className="mt-0.5 text-xs text-slate-500">{transaction.date}</p></div>
                        <p className="text-sm font-semibold text-slate-800">{transaction.amount}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Highlight strip */}
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-6">
          <div className="scroll-reveal grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/70 bg-white/70 p-3 shadow-sm backdrop-blur md:grid-cols-4">
            {highlights.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 rounded-xl px-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Icon className="h-4 w-4" /></span>
                <span className="text-sm font-medium text-slate-700">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-28">
        <div className="scroll-reveal mx-auto max-w-2xl text-center">
          <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Made for real life</span>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">All the moving pieces, <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">finally in sync.</span></h2>
          <p className="mt-5 text-base leading-7 text-slate-600">From everyday purchases to shared loans, keep the details organized and the big picture in view.</p>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text, tone }, index) => (
            <div key={title} className="scroll-reveal group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-2xl hover:shadow-brand-900/[0.08]" style={{ transitionDelay: `${index * 55}ms` }}>
              <div className={`pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gradient-to-br ${tone} opacity-0 blur-2xl transition duration-500 group-hover:opacity-25`} />
              <span className={`relative inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg shadow-slate-900/10`}><Icon className="h-5 w-5" /></span>
              <h3 className="relative mt-6 text-lg font-semibold text-slate-900">{title}</h3>
              <p className="relative mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="relative isolate overflow-hidden bg-brand-950 text-white">
        <div className="bg-grid pointer-events-none absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" />
        <div className="pointer-events-none absolute -top-40 left-1/4 -z-10 h-96 w-96 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 -z-10 h-96 w-96 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-28">
          <div className="scroll-reveal mb-14 max-w-xl">
            <span className="inline-flex rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-brand-200">Simple by nature</span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">Start small. <span className="text-brand-300">See the whole story.</span></h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {steps.map(([number, title, text], index) => (
              <div key={number} className="scroll-reveal relative rounded-3xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur transition hover:border-white/20 hover:bg-white/[0.07]" style={{ transitionDelay: `${index * 90}ms` }}>
                <span className="bg-gradient-to-br from-brand-300 to-fuchsia-300 bg-clip-text text-5xl font-bold tracking-tight text-transparent">{number}</span>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-brand-100/75">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-28">
        <div className="scroll-reveal relative isolate overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-brand-600 via-violet-600 to-fuchsia-600 px-7 py-14 text-white shadow-2xl shadow-brand-700/30 sm:px-12 md:px-16 md:py-16">
          <div className="pointer-events-none absolute -right-16 -top-32 -z-10 h-80 w-80 rounded-full border-[40px] border-white/[0.08]" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 -z-10 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="relative grid items-center gap-10 md:grid-cols-[1fr_auto]">
            <div className="max-w-xl">
              <span className="inline-flex rounded-xl bg-white/15 p-2.5 backdrop-blur"><Wallet className="h-5 w-5" /></span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">Make room for financial peace of mind.</h2>
              <p className="mt-4 text-lg leading-7 text-white/80">Start free, find your rhythm, and get a little more clarity with every entry.</p>
            </div>
            <div className="space-y-3 md:min-w-60">
              {['Free plan available', 'Your records stay yours', 'Made for phone and desktop'].map((text) => (
                <p key={text} className="flex items-center gap-2.5 text-sm text-white/90"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20"><Check className="h-3 w-3" /></span>{text}</p>
              ))}
              <Link to="/register" className="group mt-4 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-brand-700 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl">
                Create your free account <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </article>
  )
}
