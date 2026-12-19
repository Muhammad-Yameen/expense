import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Banknote, Briefcase, CreditCard, HandCoins, Receipt, Scale, TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '../../auth/AuthContext'
import { currentMonth, date, monthLabel, money, today } from '../../lib/format'
import { useApi, useCategories } from '../../lib/hooks'
import { MonthPicker, Totals } from '../../components/finance'
import { Card, EmptyState, Input, Loading, PageHeader, StatCard, cx } from '../../components/ui'
import { FEATURES } from '../../lib/features'
import type { CurrencyTotal, Expense, SalaryRecord } from '../../types'

interface Summary {
  month: string; expense_count: number
  expenses_by_currency: CurrencyTotal[]; income_by_currency: CurrencyTotal[]; cash_in_hand_by_currency: CurrencyTotal[]
  net_worth_by_currency: CurrencyTotal[]; total_assets_by_currency: CurrencyTotal[]; total_liabilities_by_currency: CurrencyTotal[]
  owed_to_me_by_currency: CurrencyTotal[]; i_owe_by_currency: CurrencyTotal[]; credit_card_outstanding_by_currency: CurrencyTotal[]
  salary: SalaryRecord | null; recent_expenses: Expense[]
  salary_totals: { currency: string; expected_amount: number; received_amount: number; months: number }[]
}

type Mode = 'month' | 'all' | 'range'

const FALLBACK = ['#4f46e5', '#f97316', '#3b82f6', '#a855f7', '#ef4444', '#eab308', '#ec4899', '#06b6d4']

export default function Dashboard() {
  const { user } = useAuth()
  const [mode, setMode] = useState<Mode>('month')
  const [month, setMonth] = useState(currentMonth())
  const [from, setFrom] = useState(`${currentMonth()}-01`)
  const [to, setTo] = useState(today())
  const rangeValid = !!from && !!to && from <= to
  const params = mode === 'all' ? { all: 1 } : mode === 'range' ? { from, to } : { month }
  const ready = mode !== 'range' || rangeValid
  const { data, isLoading } = useApi<Summary>('/dashboard/summary', params, ready)
  const { data: byCat } = useApi<{ category: string; currency: string; total: number }[]>('/dashboard/expense-by-category', params, ready)
  const { data: trend } = useApi<{ currency: string; months: { month: string; expenses: number; income: number }[] }>('/dashboard/monthly-trend')
  const { data: cats } = useCategories()

  const colorFor = (name: string, i: number) => cats?.find((c) => c.name === name)?.color ?? FALLBACK[i % FALLBACK.length]
  const mainCur = user?.default_currency ?? 'USD'
  const pie = (byCat ?? []).filter((r) => r.currency === mainCur)
  const s = mode === 'month' ? data?.salary : (data?.salary_totals.find((t) => t.currency === mainCur) ?? data?.salary_totals[0])
  const otherSalary = mode === 'month' ? [] : (data?.salary_totals ?? []).filter((t) => t !== s)
  const periodText = mode === 'all' ? 'all time' : mode === 'range' ? `${date(from)} – ${date(to)}` : monthLabel(month)
  const periodWord = mode === 'all' ? 'all time' : mode === 'range' ? 'in this period' : 'this month'
  const salaryPct = s ? Math.min(100, Math.round((s.received_amount / s.expected_amount) * 100)) : 0

  return (
    <>
      <PageHeader title={`Hello, ${user?.name?.split(' ')[0]}`} subtitle={`Here is ${periodText} at a glance.`} action={
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="flex w-full rounded-lg border border-slate-300 bg-white p-1 sm:inline-flex sm:w-auto">
            {([['month', 'Month'], ['all', 'All'], ['range', 'Date range']] as const).map(([k, l]) => (
              <button key={k} onClick={() => setMode(k)} className={cx('flex-1 whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium sm:flex-none', mode === k ? 'bg-brand-700 text-white' : 'text-slate-600 hover:text-slate-900')}>{l}</button>
            ))}
          </div>
          {mode === 'month' && <MonthPicker value={month} onChange={setMonth} />}
          {mode === 'range' && (
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="min-w-0 flex-1 sm:w-36 sm:flex-none"><Input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></div>
              <span className="text-sm text-slate-500">to</span>
              <div className="min-w-0 flex-1 sm:w-36 sm:flex-none"><Input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></div>
            </div>
          )}
        </div>
      } />
      {mode === 'range' && !rangeValid && <p className="mb-4 text-sm text-rose-600">Choose a start date that is on or before the end date.</p>}
      {isLoading || !data ? <Loading /> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Current cash balance" tone="teal" icon={<Banknote className="h-4 w-4" />} value={<Totals items={data.cash_in_hand_by_currency} empty={money(0, mainCur)} />} sub="Income − expenses − money lent + money borrowed" />
            <StatCard label={`Spent ${periodWord}`} tone="rose" icon={<Receipt className="h-4 w-4" />} value={<Totals items={data.expenses_by_currency} empty={money(0, mainCur)} />} sub={`${data.expense_count} expenses`} />
            <StatCard label={`Income ${periodWord}`} tone="teal" icon={<TrendingUp className="h-4 w-4" />} value={<Totals items={data.income_by_currency} empty={money(0, mainCur)} />} />
            <StatCard label="Owed to you" tone="sky" icon={<ArrowDownLeft className="h-4 w-4" />} value={<Totals items={data.owed_to_me_by_currency} empty={money(0, mainCur)} />} sub="Not yet paid back" />
            <StatCard label="You owe" tone="amber" icon={<ArrowUpRight className="h-4 w-4" />} value={<Totals items={data.i_owe_by_currency} empty={money(0, mainCur)} />} sub="Still to repay" />
            <StatCard label="Total assets" tone="teal" icon={<Banknote className="h-4 w-4" />} value={<Totals items={data.total_assets_by_currency} empty={money(0, mainCur)} />} sub="Cash + everything owed to you" />
            <StatCard label="Total outstanding debt" tone="amber" icon={<HandCoins className="h-4 w-4" />} value={<Totals items={data.total_liabilities_by_currency} empty={money(0, mainCur)} />} sub="All borrowed money, repaid or not" />
            <StatCard label="Net wealth" tone="sky" icon={<Scale className="h-4 w-4" />} value={<Totals items={data.net_worth_by_currency} empty={money(0, mainCur)} />} sub="Total assets − total liabilities" />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {FEATURES.salary && (
              <Card title="Salary" className="lg:col-span-1" action={<Link to="/app/salary" className="text-sm text-brand-700">Open</Link>}>
                {s ? (
                  <>
                    <div className="flex items-center gap-2 text-slate-500"><Briefcase className="h-4 w-4" /> {'month' in s ? monthLabel(s.month) : `${s.months} ${s.months === 1 ? 'month' : 'months'} · ${periodText}`}</div>
                    <p className="mt-3 text-2xl font-semibold">{money(s.received_amount, s.currency)}</p>
                    <p className="text-sm text-slate-500">of {money(s.expected_amount, s.currency)} expected</p>
                    <div className="mt-4 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${salaryPct}%` }} /></div>
                    <p className="mt-2 text-xs text-slate-500">{salaryPct}% received{s.expected_amount > s.received_amount && `, ${money(s.expected_amount - s.received_amount, s.currency)} still due`}</p>
                    {otherSalary.map((t) => <p key={t.currency} className="mt-2 text-xs text-slate-500">Also {money(t.received_amount, t.currency)} of {money(t.expected_amount, t.currency)} in {t.currency}</p>)}
                  </>
                ) : <p className="text-sm text-slate-500">No salary record for {mode === 'month' ? 'this month' : periodText}. <Link to="/app/salary" className="text-brand-700">Add one</Link></p>}
              </Card>
            )}
            <Card title="Credit cards" action={<Link to="/app/payment-sources" className="text-sm text-brand-700">Open</Link>}>
              <div className="flex items-center gap-2 text-slate-500"><CreditCard className="h-4 w-4" /> Unpaid on cards {periodWord}</div>
              <p className="mt-3 text-2xl font-semibold"><Totals items={data.credit_card_outstanding_by_currency} empty={money(0, mainCur)} /></p>
              <p className="mt-2 text-sm text-slate-500">Clear it from Payment methods when you pay your bill.</p>
            </Card>
            <Card title={`Spending by category (${mainCur})`}>
              {pie.length ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={pie} dataKey="total" nameKey="category" innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {pie.map((r, i) => <Cell key={r.category} fill={colorFor(r.category, i)} />)}
                    </Pie>
                    <Tooltip formatter={(v) => money(Number(v), mainCur)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="py-10 text-center text-sm text-slate-500">No spending in {mainCur} {periodWord}.</p>}
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card title={`Last 6 months (${trend?.currency ?? mainCur})`} className="lg:col-span-3">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={(trend?.months ?? []).map((m) => ({ ...m, label: monthLabel(m.month).split(' ')[0].slice(0, 3) }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={60} />
                  <Tooltip formatter={(v) => money(Number(v), trend?.currency)} />
                  <Legend iconType="circle" />
                  <Bar dataKey="income" name="Income" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Recent expenses" className="lg:col-span-2" action={<Link to="/app/expenses" className="text-sm text-brand-700">See all</Link>}>
              {data.recent_expenses.length ? (
                <ul className="divide-y divide-slate-100">
                  {data.recent_expenses.map((e) => (
                    <li key={e.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{e.description}</p>
                        <p className="text-xs text-slate-500">{e.category} · {date(e.date)}</p>
                      </div>
                      <span className="font-medium">{money(e.amount, e.currency)}</span>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title={`No expenses ${periodWord}`} action={<Link to="/app/expenses" className="text-sm text-brand-700">Add your first</Link>} />}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
