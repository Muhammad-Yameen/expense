import { Link } from 'react-router-dom'
import { ArrowRight, ArrowLeftRight, Briefcase, CreditCard, PieChart, Receipt, ShieldCheck, Wallet, Globe2, Check } from 'lucide-react'
import { useSeo } from '../../lib/useSeo'

const features = [
  { icon: Receipt, title: 'Daily expenses', text: 'Log spending in seconds with categories, notes and the card or cash you paid with.' },
  { icon: ArrowLeftRight, title: 'Debts both ways', text: 'Track money you owe and money owed to you. Record partial repayments until it is settled.' },
  { icon: Briefcase, title: 'Salary tracking', text: 'Set what you expect each month and record what arrives, even when it is paid in parts.' },
  { icon: CreditCard, title: 'Credit card bills', text: 'See what is still unpaid on each card, and clear it in one click when you pay the bill.' },
  { icon: Globe2, title: 'Many currencies', text: 'Every record keeps its own currency, so totals never mix rupees with dollars.' },
  { icon: PieChart, title: 'Clear reports', text: 'A monthly dashboard shows where your money went, by category and over time.' },
]

export default function Home() {
  useSeo('home', 'Expense Manager — Track expenses, debts and salary')
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-50 via-white to-white" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 md:grid-cols-2 md:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Free to start. No card needed.
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">A quiet place to keep track of your money.</h1>
            <p className="mt-5 text-lg text-slate-600">Daily expenses, money you lend and borrow, and the salary you are owed, all in one simple dashboard.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-5 py-3 font-medium text-white shadow-sm hover:bg-brand-800">Create free account <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/pricing" className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-medium text-slate-700 hover:bg-slate-50">See pricing</Link>
            </div>
          </div>
          <div className="relative">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-semibold">This month</p>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">December</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[['Spent', 'Rs 42,300', 'text-rose-600'], ['Income', 'Rs 165,000', 'text-emerald-600'], ['Owed to you', 'Rs 6,000', 'text-sky-600'], ['Salary', '67% received', 'text-amber-600']].map(([l, v, c]) => (
                  <div key={l} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{l}</p><p className={`mt-1 font-semibold ${c}`}>{v}</p></div>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {[['🍔', 'Groceries', 'Rs 4,500'], ['🚗', 'Fuel', 'Rs 6,000'], ['💡', 'Electricity bill', 'Rs 8,200']].map(([i, d, a]) => (
                  <div key={d} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm">
                    <span>{i} {d}</span><span className="font-medium">{a}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight">Everything you need. Nothing you don't.</h2>
          <p className="mt-3 text-slate-600">Built for how money really moves: in more than one currency, paid in parts, and lent to friends.</p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-6 transition hover:shadow-md">
              <span className="inline-flex rounded-lg bg-brand-50 p-2.5 text-brand-700"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-3">
          {[['1', 'Create your account', 'Sign up free. We set up common categories and payment methods for you.'],
            ['2', 'Add as you go', 'Log an expense, a loan or a salary payment in a few taps from any device.'],
            ['3', 'See the full picture', 'Your dashboard shows what you spent, what you are owed and what is still due.']].map(([n, t, d]) => (
            <div key={n}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-700 font-semibold text-white">{n}</span>
              <h3 className="mt-4 font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="grid items-center gap-10 rounded-3xl bg-brand-800 px-8 py-14 text-white md:grid-cols-2 md:px-14">
          <div>
            <Wallet className="h-8 w-8 text-brand-200" />
            <h2 className="mt-4 text-3xl font-bold">Ready to find clarity?</h2>
            <p className="mt-3 text-brand-100">Start free today. Upgrade only when you need unlimited records.</p>
          </div>
          <div className="space-y-3 md:justify-self-end">
            {['Free plan, forever', 'Your data stays private', 'Works on phone and desktop'].map((t) => (
              <p key={t} className="flex items-center gap-2 text-brand-50"><Check className="h-4 w-4" /> {t}</p>
            ))}
            <Link to="/register" className="mt-2 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-medium text-brand-800 hover:bg-brand-50">Get started <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
    </>
  )
}
