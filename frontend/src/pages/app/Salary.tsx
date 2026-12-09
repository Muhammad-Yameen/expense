import { useState, type FormEvent } from 'react'
import { Briefcase, Pencil, Plus, Trash2 } from 'lucide-react'
import { SalaryInfo } from '../../components/SalaryInfo'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '../../auth/AuthContext'
import { api, fieldErrors } from '../../lib/api'
import { CURRENCIES, currentMonth, date, monthLabel, money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { LimitBanner } from '../../components/finance'
import { Badge, Button, Card, EmptyState, Field, Input, Loading, Modal, PageHeader, Select, Table, Td, Textarea, TruncatedText } from '../../components/ui'
import type { SalaryRecord } from '../../types'

const badge = { pending: <Badge color="amber">Not paid</Badge>, partial: <Badge color="blue">Partly paid</Badge>, full: <Badge color="green">Paid in full</Badge> }

export default function Salary() {
  const [editing, setEditing] = useState<SalaryRecord | 'new' | null>(null)
  const [adding, setAdding] = useState<SalaryRecord | null>(null)
  const { data, isLoading } = useApi<SalaryRecord[]>('/salary')
  const del = useApiMutation((id: number) => api.delete(`/salary/${id}`), { invalidate: ['/salary', '/dashboard', '/plan-limits'], success: 'Salary record deleted' })
  const chart = [...(data ?? [])].reverse().slice(-12).map((s) => ({ label: monthLabel(s.month).replace(/ \d{4}$/, '').slice(0, 3), Expected: s.expected_amount, Received: s.received_amount }))

  return (
    <>
      <PageHeader title={<>Salary <SalaryInfo /></>} subtitle="What you expected each month, and what actually arrived." action={<Button onClick={() => setEditing('new')} className="w-full sm:w-auto"><Plus className="h-4 w-4" /> Add month</Button>} />
      <LimitBanner module="salary" label="salary months" />
      {isLoading ? <Loading /> : !data?.length ? (
        <EmptyState icon={<Briefcase className="h-10 w-10" />} title="No salary records yet" text="Add a month to start tracking when your salary is paid late or in parts." action={<Button onClick={() => setEditing('new')}>Add month</Button>} />
      ) : (
        <div className="space-y-6">
          {chart.length > 1 && (
            <Card title="Expected vs received">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={60} />
                  <Tooltip /><Legend iconType="circle" />
                  <Bar dataKey="Expected" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Received" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}
          <Table head={['Month', 'Expected', 'Received', 'Still due', 'Status', 'Note', 'Last paid', '']}>
            {data.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <Td className="font-medium">{monthLabel(s.month)}</Td>
                <Td>{money(s.expected_amount, s.currency)}</Td>
                <Td className="font-semibold">{money(s.received_amount, s.currency)}</Td>
                <Td className={s.expected_amount > s.received_amount ? 'text-rose-600' : 'text-slate-400'}>{money(Math.max(0, s.expected_amount - s.received_amount), s.currency)}</Td>
                <Td>{badge[s.status]}</Td>
                <Td className="text-slate-500"><TruncatedText text={s.notes} /></Td>
                <Td className="text-slate-500">{date(s.received_date)}</Td>
                <Td className="whitespace-nowrap text-right">
                  {s.status !== 'full' && <Button size="sm" variant="secondary" onClick={() => setAdding(s)}>Add payment</Button>}
                  <Button variant="ghost" size="sm" onClick={() => setEditing(s)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => confirm('Delete this month?') && del.mutate(s.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
                </Td>
              </tr>
            ))}
          </Table>
        </div>
      )}
      {editing && <SalaryForm record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {adding && <AddPayment record={adding} onClose={() => setAdding(null)} />}
    </>
  )
}

function SalaryForm({ record, onClose }: { record: SalaryRecord | null; onClose: () => void }) {
  const { user } = useAuth()
  const [form, setForm] = useState({
    month: record?.month ?? currentMonth(), expected_amount: record ? String(record.expected_amount) : '', received_amount: record ? String(record.received_amount) : '0',
    currency: record?.currency ?? user?.default_currency ?? 'USD', received_date: record?.received_date?.slice(0, 10) ?? '', notes: record?.notes ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const save = useApiMutation((body: object) => (record ? api.patch(`/salary/${record.id}`, body) : api.post('/salary', body)),
    { invalidate: ['/salary', '/dashboard', '/plan-limits'], success: 'Salary saved', onSuccess: onClose, onError: (e) => { setErrors(fieldErrors(e)) } })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate({ ...form, expected_amount: Number(form.expected_amount), received_amount: Number(form.received_amount || 0), received_date: form.received_date || null, notes: form.notes || null })
  }
  return (
    <Modal open onClose={onClose} title={record ? `Edit ${monthLabel(record.month)}` : 'Add salary month'}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Month" error={errors.month}><Input type="month" value={form.month} onChange={set('month')} required /></Field>
          <Field label="Currency"><Select value={form.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Expected salary" error={errors.expected_amount}><Input type="number" step="0.01" min="0.01" value={form.expected_amount} onChange={set('expected_amount')} required /></Field>
          <Field label="Received so far" error={errors.received_amount}><Input type="number" step="0.01" min="0" value={form.received_amount} onChange={set('received_amount')} /></Field>
        </div>
        <Field label="Date received (optional)"><Input type="date" value={form.received_date} onChange={set('received_date')} /></Field>
        <Field label="Notes (optional)"><Textarea value={form.notes} onChange={set('notes')} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}

function AddPayment({ record, onClose }: { record: SalaryRecord; onClose: () => void }) {
  const due = record.expected_amount - record.received_amount
  const [amount, setAmount] = useState(String(due))
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useApiMutation(() => api.post(`/salary/${record.id}/payment`, { amount: Number(amount), received_date: day }),
    { invalidate: ['/salary', '/dashboard'], success: 'Payment added', onSuccess: onClose, onError: (e) => setErrors(fieldErrors(e)) })
  return (
    <Modal open onClose={onClose} title={`Add a payment for ${monthLabel(record.month)}`}>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(undefined) }} className="space-y-4">
        <p className="text-sm text-slate-600">{money(due, record.currency)} is still due.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Amount (${record.currency})`} error={errors.amount}><Input type="number" step="0.01" min="0.01" max={due} value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus /></Field>
          <Field label="Date"><Input type="date" value={day} onChange={(e) => setDay(e.target.value)} required /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Add payment</Button>
        </div>
      </form>
    </Modal>
  )
}
