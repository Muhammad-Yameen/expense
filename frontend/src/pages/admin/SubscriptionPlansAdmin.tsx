import { useState, type FormEvent } from 'react'
import { Pencil } from 'lucide-react'
import { api, fieldErrors } from '../../lib/api'
import { money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Badge, Button, Field, Input, Loading, Modal, PageHeader, Table, Td, Textarea } from '../../components/ui'
import type { SubscriptionPlan } from '../../types'

const KEY_LABEL: Record<string, string> = { monthly: 'Monthly', yearly: 'Yearly', lifetime: 'Lifetime' }

export default function SubscriptionPlansAdmin() {
  const { data, isLoading } = useApi<SubscriptionPlan[]>('/admin/subscription-plans')
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null)

  return (
    <>
      <PageHeader title="Subscription plans" subtitle="There's no payment gateway yet — users request one of these and you activate it manually after payment." />
      {isLoading || !data ? <Loading /> : (
        <Table head={['Plan', 'Price', 'Duration', 'Status', '']}>
          {data.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <Td><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{KEY_LABEL[p.key] ?? p.key}</p></Td>
              <Td>{money(p.price, p.currency)}</Td>
              <Td>{p.duration_days ? `${p.duration_days} days` : 'Never expires'}</Td>
              <Td>{p.is_active ? <Badge color="green">Active</Badge> : <Badge>Hidden</Badge>}</Td>
              <Td className="text-right">
                <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      {editing && <PlanForm plan={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function PlanForm({ plan, onClose }: { plan: SubscriptionPlan; onClose: () => void }) {
  const [f, setF] = useState({
    name: plan.name, price: String(plan.price), currency: plan.currency,
    duration_days: plan.duration_days === null ? '' : String(plan.duration_days),
    is_active: plan.is_active, features: (plan.features ?? []).join('\n'),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useApiMutation((b: object) => api.put(`/admin/subscription-plans/${plan.id}`, b),
    { invalidate: ['/admin/subscription-plans', '/subscription-plans'], success: 'Plan saved', onSuccess: onClose, onError: (e) => { setErrors(fieldErrors(e)) } })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate({
      name: f.name,
      price: Number(f.price),
      currency: f.currency,
      duration_days: plan.key === 'lifetime' ? null : (f.duration_days ? Number(f.duration_days) : null),
      is_active: f.is_active,
      features: f.features.split('\n').map((s) => s.trim()).filter(Boolean),
    })
  }

  return (
    <Modal open onClose={onClose} title={`Edit ${KEY_LABEL[plan.key] ?? plan.key} plan`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Display name" error={errors.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price" error={errors.price}><Input type="number" step="0.01" min="0" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} required /></Field>
          <Field label="Currency"><Input value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} maxLength={10} required /></Field>
        </div>
        {plan.key !== 'lifetime' && (
          <Field label="Duration (days)" error={errors.duration_days} hint={plan.key === 'yearly' ? 'Usually 365' : 'Usually 30'}>
            <Input type="number" min="1" value={f.duration_days} onChange={(e) => setF({ ...f, duration_days: e.target.value })} required />
          </Field>
        )}
        <Field label="Features (one per line)" hint="Shown to the user when choosing a plan.">
          <Textarea rows={4} value={f.features} onChange={(e) => setF({ ...f, features: e.target.value })} placeholder={'Unlimited expenses\nPriority support'} />
        </Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> Show this plan to users</label>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Save</Button></div>
      </form>
    </Modal>
  )
}
