import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Briefcase, CreditCard, Receipt, TrendingUp, Wallet } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '../../auth/AuthContext'
import { currentMonth, date, monthLabel, money } from '../../lib/format'
import { useApi, useCategories } from '../../lib/hooks'
import { MonthPicker, Totals } from '../../components/finance'
import { Card, EmptyState, Loading, PageHeader, StatCard } from '../../components/ui'
import type { CurrencyTotal, Expense, SalaryRecord } from '../../types'

interface Summary {
  month: string; expense_count: number
  expenses_by_currency: CurrencyTotal[]; income_by_currency: CurrencyTotal[]; wealth_by_currency: CurrencyTotal[]
  owed_to_me_by_currency: CurrencyTotal[]; i_owe_by_currency: CurrencyTotal[]; credit_card_outstanding_by_currency: CurrencyTotal[]
  salary: SalaryRecord | null; recent_expenses: Expense[]
}

const FALLBACK = ['#0d9488', '#f97316', '#3b82f6', '#a855f7', '#ef4444', '#eab308', '#ec4899', '#06b6d4']

export default function Dashboard() {
  const { user } = useAuth()
  const [month, setMonth] = useState(currentMonth())
  const { data, isLoading } = useApi<Summary>('/dashboard/summary', { month })
  const { data: byCat } = useApi<{ category: string; currency: string; total: number }[]>('/dashboard/expense-by-category', { month })
  const { data: trend } = useApi<{ currency: string; months: { month: string; expenses: number; income: number }[] }>('/dashboard/monthly-trend')
  const { data: cats } = useCategories()

  const colorFor = (name: string, i: number) => cats?.find((c) => c.name === name)?.color ?? FALLBACK[i % FALLBACK.length]
  const mainCur = user?.default_currency ?? 'USD'
  const pie = (byCat ?? []).filter((r) => r.currency === mainCur)
  const s = data?.salary
  const salaryPct = s ? Math.min(100, Math.round((s.received_amount / s.expected_amount) * 100)) : 0

  return (
    <>
      <PageHeader title={`Hello, ${user?.name?.split(' ')[0]}`} subtitle={`Here is ${monthLabel(month)} at a glance.`} action={<MonthPicker value={month} onChange={setMonth} />} />
      {isLoading || !data ? <Loading /> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Wealth" tone="violet" icon={<Wallet className="h-4 w-4" />} value={<Totals items={data.wealth_by_currency} empty={money(0, mainCur)} />} sub="All-time income minus expenses" />
            <StatCard label="Spent this month" tone="rose" icon={<Receipt className="h-4 w-4" />} value={<Totals items={data.expenses_by_currency} empty={money(0, mainCur)} />} sub={`${data.expense_count} expenses`} />
            <StatCard label="Income this month" tone="teal" icon={<TrendingUp className="h-4 w-4" />} value={<Totals items={data.income_by_currency} empty={money(0, mainCur)} />} />
            <StatCard label="Owed to you" tone="sky" icon={<ArrowDownLeft className="h-4 w-4" />} value={<Totals items={data.owed_to_me_by_currency} empty={money(0, mainCur)} />} sub="Not yet paid back" />
            <StatCard label="You owe" tone="amber" icon={<ArrowUpRight className="h-4 w-4" />} value={<Totals items={data.i_owe_by_currency} empty={money(0, mainCur)} />} sub="Still to repay" />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Salary" className="lg:col-span-1" action={<Link to="/app/salary" className="text-sm text-brand-700">Open</Link>}>
              {s ? (
                <>
                  <div className="flex items-center gap-2 text-slate-500"><Briefcase className="h-4 w-4" /> {monthLabel(s.month)}</div>
                  <p className="mt-3 text-2xl font-semibold">{money(s.received_amount, s.currency)}</p>
                  <p className="text-sm text-slate-500">of {money(s.expected_amount, s.currency)} expected</p>
                  <div className="mt-4 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${salaryPct}%` }} /></div>
                  <p className="mt-2 text-xs text-slate-500">{salaryPct}% received{s.expected_amount > s.received_amount && `, ${money(s.expected_amount - s.received_amount, s.currency)} still due`}</p>
                </>
              ) : <p className="text-sm text-slate-500">No salary record for this month. <Link to="/app/salary" className="text-brand-700">Add one</Link></p>}
            </Card>
            <Card title="Credit cards" action={<Link to="/app/payment-sources" className="text-sm text-brand-700">Open</Link>}>
              <div className="flex items-center gap-2 text-slate-500"><CreditCard className="h-4 w-4" /> Unpaid on cards</div>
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
              ) : <p className="py-10 text-center text-sm text-slate-500">No spending in {mainCur} this month.</p>}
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
                  <Bar dataKey="income" name="Income" fill="#14b8a6" radius={[4, 4, 0, 0]} />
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
              ) : <EmptyState title="No expenses yet" action={<Link to="/app/expenses" className="text-sm text-brand-700">Add your first</Link>} />}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
