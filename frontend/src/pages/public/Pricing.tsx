import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { useApi } from '../../lib/hooks'
import { money } from '../../lib/format'
import { useSeo } from '../../lib/useSeo'
import { Loading, Select, cx } from '../../components/ui'
import type { Pricing as P } from '../../types'

const freeFeatures = ['Expenses, income, debts and salary', 'Limited records per module', 'Multi-currency', 'Earn extra records by watching ads']
const proFeatures = ['Unlimited records everywhere', 'Everything in Free', 'No ads', 'Priority support', 'Referral bonus for friends you invite']

export default function Pricing() {
  useSeo('pricing', 'Pricing — Expense Manager')
  const { data, isLoading } = useApi<P[]>('/public/pricing')
  const [code, setCode] = useState('DEFAULT')
  const [yearly, setYearly] = useState(false)

  useEffect(() => {
    if (data && !data.find((p) => p.country_code === code) && data[0]) setCode(data[0].country_code)
  }, [data, code])

  const p = data?.find((x) => x.country_code === code)
  const saving = p && p.monthly_price > 0 ? Math.round((1 - p.yearly_price / (p.monthly_price * 12)) * 100) : 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-20">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">Simple, fair pricing</h1>
        <p className="mt-3 text-slate-600">Prices are set for each country, in your local currency.</p>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <div className="w-60">
          <Select value={code} onChange={(e) => setCode(e.target.value)} aria-label="Country">
            {data?.map((x) => <option key={x.id} value={x.country_code}>{x.country_name}</option>)}
          </Select>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {[false, true].map((y) => (
            <button key={String(y)} onClick={() => setYearly(y)}
              className={cx('rounded-md px-4 py-1.5 text-sm font-medium', yearly === y ? 'bg-brand-700 text-white' : 'text-slate-600')}>
              {y ? `Yearly${saving > 0 ? ` (save ${saving}%)` : ''}` : 'Monthly'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <Loading /> : (
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <h2 className="text-lg font-semibold">Free</h2>
            <p className="mt-1 text-sm text-slate-500">Perfect for getting started</p>
            <p className="mt-6 text-4xl font-bold">{money(0, p?.currency ?? 'USD')}</p>
            <ul className="mt-6 space-y-3 text-sm">{freeFeatures.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 text-brand-600" />{f}</li>)}</ul>
            <Link to="/register" className="mt-8 block rounded-lg border border-slate-300 py-2.5 text-center font-medium hover:bg-slate-50">Start free</Link>
          </div>
          <div className="relative rounded-2xl border-2 border-brand-600 bg-white p-8 shadow-lg">
            <span className="absolute -top-3 left-8 rounded-full bg-brand-700 px-3 py-0.5 text-xs font-medium text-white">Most popular</span>
            <h2 className="text-lg font-semibold">Pro</h2>
            <p className="mt-1 text-sm text-slate-500">For complete financial clarity</p>
            <p className="mt-6 text-4xl font-bold">
              {p ? money(yearly ? p.yearly_price : p.monthly_price, p.currency) : '—'}
              <span className="text-base font-normal text-slate-500">/{yearly ? 'year' : 'month'}</span>
            </p>
            <ul className="mt-6 space-y-3 text-sm">{proFeatures.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 text-brand-600" />{f}</li>)}</ul>
            <Link to="/register" className="mt-8 block rounded-lg bg-brand-700 py-2.5 text-center font-medium text-white hover:bg-brand-800">Get Pro</Link>
          </div>
        </div>
      )}
    </div>
  )
}
