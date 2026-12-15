import { ChevronLeft, ChevronRight, Lock, PlayCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { monthLabel, money, shiftMonth } from '../lib/format'
import { useApiMutation, usePlanLimits } from '../lib/hooks'
import type { CurrencyTotal } from '../types'
import { Button } from './ui'

export function MonthPicker({ value, onChange, className }: { value: string; onChange: (m: string) => void; className?: string }) {
  return (
    <div className={`flex w-full items-center justify-between rounded-lg border border-slate-300 bg-white sm:inline-flex sm:w-auto ${className ?? ''}`}>
      <button className="px-2 py-2 text-slate-500 hover:text-slate-900" onClick={() => onChange(shiftMonth(value, -1))} aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
      <span className="min-w-36 flex-1 text-center text-sm font-medium">{monthLabel(value)}</span>
      <button className="px-2 py-2 text-slate-500 hover:text-slate-900" onClick={() => onChange(shiftMonth(value, 1))} aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
    </div>
  )
}

/** Totals in several currencies, one per line. */
export function Totals({ items, empty = '0' }: { items?: CurrencyTotal[]; empty?: string }) {
  if (!items?.length) return <span>{empty}</span>
  return <span className="flex flex-col">{items.map((t) => <span key={t.currency}>{money(t.total, t.currency)}</span>)}</span>
}

/** Shows how many free-plan records are left, with a way to get more. */
export function LimitBanner({ module, label }: { module: 'expenses' | 'debts' | 'salary' | 'categories' | 'income' | 'payment_sources'; label: string }) {
  const { data } = usePlanLimits()
  const unlock = useApiMutation(() => api.post(`/ads/unlock/${module}`), { invalidate: ['/plan-limits'], success: 'Extra records unlocked. Thanks for watching!' })
  const l = data?.[module]
  if (!l || l.limit === null) return null
  const max = l.limit + l.adCreditsRemaining
  const reached = l.current >= max
  return (
    <div className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${reached ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-slate-600'}`}>
      <span className="flex items-center gap-2">
        {reached && <Lock className="h-4 w-4" />}
        Free plan: {l.current} of {max} {label} used.{reached && ' You have reached your limit.'}
      </span>
      <span className="flex gap-2">
        {l.canWatchAd && (
          <Button size="sm" variant="secondary" loading={unlock.isPending} onClick={() => unlock.mutate(undefined)}>
            <PlayCircle className="h-4 w-4" /> Watch an ad for more
          </Button>
        )}
        <Link to="/app/subscription" className="rounded-lg bg-brand-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-800">Go Premium</Link>
      </span>
    </div>
  )
}
