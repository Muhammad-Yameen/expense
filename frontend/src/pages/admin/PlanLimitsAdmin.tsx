import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Button, Card, Input, Loading, PageHeader } from '../../components/ui'
import { FEATURES } from '../../lib/features'

interface Limit { module: string; plan_type: string; max_records: number | null; is_premium: boolean }
const MODULES = ['expenses', 'debts', 'salary', 'categories', 'income', 'payment_sources'].filter((m) => m !== 'salary' || FEATURES.salary)
const LABELS: Record<string, string> = { payment_sources: 'Payment methods' }

export default function PlanLimitsAdmin() {
  const { data, isLoading } = useApi<Limit[]>('/admin/plan-limits')
  const [free, setFree] = useState<Record<string, string>>({})
  useEffect(() => {
    if (data) setFree(Object.fromEntries(MODULES.map((m) => [m, String(data.find((l) => l.module === m && l.plan_type === 'free')?.max_records ?? '')])))
  }, [data])
  const save = useApiMutation((b: object) => api.put('/admin/plan-limits', b), { invalidate: ['/admin/plan-limits', '/plan-limits'], success: 'Limits saved' })
  if (isLoading) return <Loading />
  const submit = () => save.mutate({ limits: MODULES.map((m) => ({ module: m, plan_type: 'free', max_records: free[m] === '' ? null : Number(free[m]) })) })

  return (
    <>
      <PageHeader title="Free plan limits" subtitle="How many records a free user can create in each section. Paid plans are unlimited." />
      <Card className="max-w-xl">
        <div className="space-y-4">
          {MODULES.map((m) => (
            <div key={m} className="flex items-center justify-between gap-4">
              <span className="font-medium capitalize">{LABELS[m] ?? m}</span>
              <Input type="number" min="0" className="w-32" placeholder="Unlimited" value={free[m] ?? ''} onChange={(e) => setFree({ ...free, [m]: e.target.value })} />
            </div>
          ))}
          <p className="text-xs text-slate-500">Leave a box empty for no limit. Users who watch an ad get extra records on top of these (set under Ads).</p>
          <Button onClick={submit} loading={save.isPending}>Save limits</Button>
        </div>
      </Card>
    </>
  )
}
