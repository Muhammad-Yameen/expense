import { useState, type FormEvent } from 'react'
import { CreditCard, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { api, fieldErrors } from '../../lib/api'
import { money } from '../../lib/format'
import { useApiMutation, usePaymentSources } from '../../lib/hooks'
import { LimitBanner } from '../../components/finance'
import { Badge, Button, EmptyState, Field, Input, Loading, Modal, PageHeader, Select } from '../../components/ui'
import type { PaymentSource, PaymentType } from '../../types'

const TYPES: [PaymentType, string][] = [['cash', 'Cash'], ['debit_card', 'Debit card'], ['credit_card', 'Credit card'], ['bank_transfer', 'Bank transfer'], ['other', 'Other']]

export default function PaymentSources() {
  const { data, isLoading } = usePaymentSources()
  const [editing, setEditing] = useState<PaymentSource | 'new' | null>(null)
  const inv = ['/payment-sources', '/expenses', '/dashboard', '/plan-limits']
  const del = useApiMutation((id: number) => api.delete(`/payment-sources/${id}`), { invalidate: inv, success: 'Payment method deleted' })
  const settle = useApiMutation((id: number) => api.post(`/payment-sources/${id}/settle`), { invalidate: inv, success: 'Card bill marked as paid' })

  return (
    <>
      <PageHeader title="Payment methods" subtitle="Cash, cards and accounts you pay with. Credit cards show what is still unpaid."
        action={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add method</Button>} />
      <LimitBanner module="payment_sources" label="payment methods" />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState icon={<CreditCard className="h-10 w-10" />} title="No payment methods" /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg text-xl" style={{ background: `${s.color}22` }}>{s.icon}</span>
                <div className="flex-1">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-slate-500">{TYPES.find(([t]) => t === s.type)?.[1]}</p>
                </div>
                {s.is_default && <Badge color="teal"><Star className="mr-1 h-3 w-3" />Default</Badge>}
              </div>
              {s.type === 'credit_card' && (
                <div className="mt-4 rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Unpaid on this card</p>
                  {s.outstanding_by_currency.length
                    ? s.outstanding_by_currency.map((o) => <p key={o.currency} className="font-semibold text-rose-600">{money(o.total, o.currency)}</p>)
                    : <p className="font-semibold text-emerald-600">All paid</p>}
                  {s.outstanding_by_currency.length > 0 && (
                    <Button size="sm" className="mt-2" loading={settle.isPending} onClick={() => confirm('Mark every unpaid expense on this card as paid?') && settle.mutate(s.id)}>I paid the bill</Button>
                  )}
                </div>
              )}
              <div className="mt-3 flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => setEditing(s)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => confirm(`Delete "${s.name}"?`) && del.mutate(s.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {editing && <SourceForm source={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function SourceForm({ source, onClose }: { source: PaymentSource | null; onClose: () => void }) {
  const [form, setForm] = useState({ name: source?.name ?? '', type: source?.type ?? 'debit_card', is_default: source?.is_default ?? false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useApiMutation((body: object) => (source ? api.patch(`/payment-sources/${source.id}`, body) : api.post('/payment-sources', body)),
    { invalidate: ['/payment-sources', '/plan-limits'], success: 'Payment method saved', onSuccess: onClose, onError: (e) => { setErrors(fieldErrors(e)) } })
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(form) }
  return (
    <Modal open onClose={onClose} title={source ? 'Edit payment method' : 'Add payment method'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus placeholder="e.g. Meezan Visa" /></Field>
        <Field label="Type"><Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as PaymentType })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} /> Use by default for new expenses</label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}
