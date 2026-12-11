import { Check, Crown } from 'lucide-react'
import { api } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Alert, Badge, Button, Card, Loading, PageHeader } from '../../components/ui'
import { FEATURES } from '../../lib/features'
import type { ModuleLimit, Pricing, Subscription as Sub } from '../../types'

const LABELS: Record<string, string> = { payment_sources: 'Payment methods' }

export default function Subscription() {
  const { data: current, isLoading } = useApi<{ plan: string; subscription: Sub | null }>('/subscriptions/current')
  const { data: price, error } = useApi<Pricing & { yearly_savings_percent: number }>('/subscriptions/pricing')
  const { data: limits } = useApi<Record<string, ModuleLimit>>('/plan-limits')
  const inv = ['/subscriptions', '/plan-limits']
  const subscribe = useApiMutation((cycle: string) => api.post('/subscriptions/subscribe', { billing_cycle: cycle }), { invalidate: inv, success: 'Welcome to Pro!' })
  const cancel = useApiMutation(() => api.post('/subscriptions/cancel'), { invalidate: inv, success: 'Subscription cancelled' })

  if (isLoading) return <Loading />
  const sub = current?.subscription

  return (
    <>
      <PageHeader title="Subscription" subtitle="Your plan and what it includes." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Current plan" className="lg:col-span-1">
          <div className="flex items-center gap-2">
            {sub ? <Crown className="h-5 w-5 text-amber-500" /> : null}
            <p className="text-2xl font-semibold capitalize">{sub ? `Pro (${sub.billing_cycle})` : 'Free'}</p>
          </div>
          {sub ? (
            <div className="mt-4 space-y-1 text-sm text-slate-600">
              <p>{money(sub.price, sub.currency)} per {sub.billing_cycle === 'monthly' ? 'month' : 'year'}</p>
              <p>Renews or ends on {date(sub.expires_at)}</p>
              <Button variant="secondary" className="mt-4" loading={cancel.isPending} onClick={() => confirm('Cancel your subscription? You will return to the free plan.') && cancel.mutate(undefined)}>Cancel subscription</Button>
            </div>
          ) : (
            <div className="mt-4 space-y-2 text-sm">
              {limits && Object.entries(limits).filter(([m]) => m !== 'salary' || FEATURES.salary).map(([m, l]) => (
                <p key={m} className="flex justify-between capitalize text-slate-600"><span>{LABELS[m] ?? m}</span><span>{l.limit === null ? 'Unlimited' : `${l.current} / ${l.limit + l.adCreditsRemaining}`}</span></p>
              ))}
            </div>
          )}
        </Card>
        {!sub && (
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {error || !price ? <Alert tone="amber">Pricing has not been set up yet. Please check back soon.</Alert> : (
              (['monthly', 'yearly'] as const).map((cycle) => (
                <div key={cycle} className={`rounded-xl border bg-white p-6 shadow-sm ${cycle === 'yearly' ? 'border-2 border-brand-600' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <p className="font-semibold capitalize">{cycle}</p>
                    {cycle === 'yearly' && price.yearly_savings_percent > 0 && <Badge color="teal">Save {price.yearly_savings_percent}%</Badge>}
                  </div>
                  <p className="mt-3 text-3xl font-bold">{money(cycle === 'monthly' ? price.monthly_price : price.yearly_price, price.currency)}</p>
                  <p className="text-sm text-slate-500">per {cycle === 'monthly' ? 'month' : 'year'}</p>
                  <ul className="mt-4 space-y-2 text-sm">{['Unlimited records', 'No ads', 'Priority support'].map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 text-brand-600" />{f}</li>)}</ul>
                  <Button className="mt-6 w-full" loading={subscribe.isPending && subscribe.variables === cycle} onClick={() => subscribe.mutate(cycle)}>Choose {cycle}</Button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </>
  )
}
