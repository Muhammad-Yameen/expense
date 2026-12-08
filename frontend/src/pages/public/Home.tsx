import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeftRight, ArrowRight, ArrowUpRight, Briefcase, Check, CreditCard,
  Globe2, PieChart, Receipt, ShieldCheck, Sparkles, TrendingUp, Wallet,
} from 'lucide-react'
import { useSeo } from '../../lib/useSeo'

const features = [
  { icon: Receipt, title: 'Everyday spending', text: 'Capture expenses in seconds and see exactly where your money goes.' },
  { icon: ArrowLeftRight, title: 'Money both ways', text: 'Keep track of what you owe and what friends owe you, down to every repayment.' },
  { icon: Briefcase, title: 'Salary, made clear', text: 'Know what is expected, what has arrived, and what is still on the way.' },
  { icon: CreditCard, title: 'Cards without surprises', text: 'See unpaid balances for each card and stay ahead of your next bill.' },
  { icon: Globe2, title: 'Currencies kept separate', text: 'Track each record in its own currency—no confusing mixed totals.' },
  { icon: PieChart, title: 'A clearer picture', text: 'Understand your month with simple, useful reports by category.' },
]

const transactions = [
  { icon: '🛒', label: 'Groceries', date: 'Today, 10:42 AM', amount: '-$ 4,500', color: 'bg-amber-50' },
  { icon: '🚗', label: 'Fuel', date: 'Yesterday', amount: '-$ 6,000', color: 'bg-sky-50' },
  { icon: '💡', label: 'Electricity bill', date: 'Dec 18', amount: '-$ 8,200', color: 'bg-violet-50' },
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
    <article ref={pageRef}>
      <section className="relative isolate overflow-hidden bg-[#f7faf8]">
        <div className="pointer-events-none absolute -right-36 -top-40 -z-10 h-[34rem] w-[34rem] rounded-full bg-brand-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-emerald-100/60 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-16 sm:px-6 md:grid-cols-[1fr_0.95fr] md:gap-10 md:pb-28 md:pt-24">
          <div className="scroll-reveal">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-brand-800 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              A little more clarity, every day
            </span>
            <h1 className="mt-6 max-w-xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-slate-950 sm:text-6xl">
              Your money, <span className="text-brand-700">in a better place.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
              Expenses, income, debts and salary—together in one calm, clear space. Know where you stand without the spreadsheet shuffle.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-900/15 transition hover:-translate-y-0.5 hover:bg-brand-800">
                Start for free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/pricing" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white">
                Explore plans <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-700" /> Private by design</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-brand-700" /> Free to get started</span>
            </div>
          </div>

          <div className="scroll-reveal relative mx-auto w-full max-w-[510px] [transition-delay:120ms]">
            <div className="absolute -left-5 -top-20 z-10 hidden rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-xl shadow-slate-900/10 sm:block">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><TrendingUp className="h-5 w-5" /></span>
                <div><p className="text-xs text-slate-500">Monthly savings</p><p className="mt-0.5 text-sm font-semibold text-slate-900">Looking good</p></div>
              </div>
            </div>
            <div className="absolute -right-3 bottom-14 z-10 hidden rounded-2xl border border-white/80 bg-white/95 px-4 py-3 shadow-xl shadow-slate-900/10 sm:block">
              <p className="text-xs text-slate-500">Salary received</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">67% <span className="text-sm font-normal text-slate-500">this month</span></p>
            </div>
            <div className="rounded-[1.75rem] border border-white bg-white/90 p-3 shadow-2xl shadow-slate-900/10 backdrop-blur sm:p-5">
              <div className="rounded-[1.25rem] bg-[#f8faf9] p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Your overview</p>
                    <p className="mt-1 text-xs text-slate-500">A snapshot of your finances</p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">December⌄</span>
                </div>
                <div className="mt-5 rounded-2xl bg-brand-800 p-5 text-white">
                  <div className="flex items-start justify-between">
                    <div><p className="text-sm text-brand-100">Available balance</p><p className="mt-2 text-3xl font-semibold tracking-tight">$ 108,700</p></div>
                    <span className="rounded-xl bg-white/10 p-2.5"><Wallet className="h-5 w-5" /></span>
                  </div>
                  <div className="mt-5 flex items-center gap-2 text-xs text-brand-100"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15"><TrendingUp className="h-3 w-3" /></span> You’re building a good habit</div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-slate-100 bg-white p-3.5">
                    <p className="text-xs text-slate-500">Income</p><p className="mt-1.5 text-lg font-semibold text-slate-900">$ 165,000</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-emerald-50"><div className="h-full w-3/4 rounded-full bg-emerald-500" /></div>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-white p-3.5">
                    <p className="text-xs text-slate-500">Spent</p><p className="mt-1.5 text-lg font-semibold text-slate-900">$ 42,300</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rose-50"><div className="h-full w-2/5 rounded-full bg-rose-400" /></div>
                  </div>
                </div>
                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-900">Recent activity</p><span className="text-xs font-medium text-brand-700">See all</span></div>
                  <div className="space-y-1">
                    {transactions.map((transaction) => (
                      <div key={transaction.label} className="flex items-center gap-3 rounded-xl px-2 py-2.5">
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
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-28">
        <div className="scroll-reveal mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Made for real life</span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">All the moving pieces, finally in sync.</h2>
          <p className="mt-4 text-base leading-7 text-slate-600">From everyday purchases to shared loans, keep the details organized and the big picture in view.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }, index) => (
            <div key={title} className="scroll-reveal rounded-2xl border border-slate-200/80 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-xl hover:shadow-slate-900/[0.04]" style={{ transitionDelay: `${index * 55}ms` }}>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-5 font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-100 bg-[#f8faf9]">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-24">
          <div className="scroll-reveal mb-12 max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Simple by nature</span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Start small. See the whole story.</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3 md:gap-10">
            {[
              ['01', 'Set up your space', 'Create your account and start with practical categories and payment methods.'],
              ['02', 'Add things as they happen', 'Record spending, income, a loan or a salary payment in just a few taps.'],
              ['03', 'Feel more in control', 'Check your dashboard for what came in, what went out and what is still due.'],
            ].map(([number, title, text], index) => (
              <div key={number} className="scroll-reveal border-t border-slate-200 pt-5" style={{ transitionDelay: `${index * 90}ms` }}>
                <span className="text-sm font-semibold tracking-wide text-brand-700">{number}</span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6 md:py-28">
        <div className="scroll-reveal relative overflow-hidden rounded-[2rem] bg-brand-800 px-7 py-12 text-white sm:px-12 md:px-16 md:py-14">
          <div className="pointer-events-none absolute -right-16 -top-32 h-80 w-80 rounded-full border-[40px] border-white/[0.06]" />
          <div className="pointer-events-none absolute -right-3 -top-20 h-64 w-64 rounded-full border border-white/[0.12]" />
          <div className="relative grid items-center gap-10 md:grid-cols-[1fr_auto]">
            <div className="max-w-xl">
              <span className="inline-flex rounded-lg bg-white/10 p-2.5 text-brand-100"><Wallet className="h-5 w-5" /></span>
              <h2 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">Make room for financial peace of mind.</h2>
              <p className="mt-4 leading-7 text-brand-100">Start free, find your rhythm, and get a little more clarity with every entry.</p>
            </div>
            <div className="space-y-3 md:min-w-56">
              {['Free plan available', 'Your records stay yours', 'Made for phone and desktop'].map((text) => (
                <p key={text} className="flex items-center gap-2.5 text-sm text-brand-50"><Check className="h-4 w-4 shrink-0 text-brand-200" />{text}</p>
              ))}
              <Link to="/register" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-semibold text-brand-800 transition hover:-translate-y-0.5 hover:bg-brand-50">
                Create your free account <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </article>
  )
}
