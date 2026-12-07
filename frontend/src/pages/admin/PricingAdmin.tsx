import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { api, fieldErrors } from '../../lib/api'
import { CURRENCIES, money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Badge, Button, Field, Input, Loading, Modal, PageHeader, Select, Table, Td } from '../../components/ui'
import type { Pricing } from '../../types'

export default function PricingAdmin() {
  const { data, isLoading } = useApi<Pricing[]>('/admin/pricing')
  const [editing, setEditing] = useState<Pricing | 'new' | null>(null)
  const del = useApiMutation((id: number) => api.delete(`/admin/pricing/${id}`), { invalidate: ['/admin/pricing', '/public'], success: 'Price deleted' })
  return (
    <>
      <PageHeader title="Pricing by country" subtitle='Users get the price for their country, or the "DEFAULT" row if their country has none.' action={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add country</Button>} />
      {isLoading ? <Loading /> : (
        <Table head={['Country', 'Currency', 'Monthly', 'Yearly', 'Referral bonus', 'Status', '']}>
          {data?.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <Td><p className="font-medium">{p.country_name}</p><p className="text-xs text-slate-500">{p.country_code}</p></Td>
              <Td>{p.currency}</Td>
              <Td>{money(p.monthly_price, p.currency)}</Td>
              <Td>{money(p.yearly_price, p.currency)}</Td>
              <Td>{p.referral_bonus_percent}%</Td>
              <Td>{p.is_active ? <Badge color="green">Active</Badge> : <Badge>Hidden</Badge>}</Td>
              <Td className="whitespace-nowrap text-right">
                <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => confirm(`Delete pricing for ${p.country_name}?`) && del.mutate(p.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      {editing && <PriceForm price={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function PriceForm({ price, onClose }: { price: Pricing | null; onClose: () => void }) {
  const [f, setF] = useState({
    country_code: price?.country_code ?? '', country_name: price?.country_name ?? '', currency: price?.currency ?? 'USD',
    monthly_price: String(price?.monthly_price ?? ''), yearly_price: String(price?.yearly_price ?? ''),
    referral_bonus_percent: String(price?.referral_bonus_percent ?? 10), is_active: price?.is_active ?? true,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = useApiMutation((b: object) => (price ? api.put(`/admin/pricing/${price.id}`, b) : api.post('/admin/pricing', b)),
    { invalidate: ['/admin/pricing', '/public'], success: 'Pricing saved', onSuccess: onClose, onError: (e) => { setErrors(fieldErrors(e)) } })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate({ ...f, country_code: f.country_code.toUpperCase(), monthly_price: Number(f.monthly_price), yearly_price: Number(f.yearly_price), referral_bonus_percent: Number(f.referral_bonus_percent) })
  }
  return (
    <Modal open onClose={onClose} title={price ? `Edit ${price.country_name}` : 'Add country pricing'}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Code" error={errors.country_code} hint="PK, US or DEFAULT"><Input value={f.country_code} onChange={set('country_code')} required className="uppercase" /></Field>
          <div className="col-span-2"><Field label="Country name" error={errors.country_name}><Input value={f.country_name} onChange={set('country_name')} required /></Field></div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Currency"><Select value={f.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Monthly" error={errors.monthly_price}><Input type="number" step="0.01" min="0" value={f.monthly_price} onChange={set('monthly_price')} required /></Field>
          <Field label="Yearly" error={errors.yearly_price}><Input type="number" step="0.01" min="0" value={f.yearly_price} onChange={set('yearly_price')} required /></Field>
        </div>
        <Field label="Referral bonus (%)" error={errors.referral_bonus_percent}><Input type="number" min="0" max="100" value={f.referral_bonus_percent} onChange={set('referral_bonus_percent')} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> Show this price</label>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Save</Button></div>
      </form>
    </Modal>
  )
}
