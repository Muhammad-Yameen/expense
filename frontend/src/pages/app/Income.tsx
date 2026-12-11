import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2, TrendingUp } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { api, fieldErrors } from '../../lib/api'
import { CURRENCIES, currentMonth, date, money, monthLabel, today } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { LimitBanner, MonthPicker } from '../../components/finance'
import { Button, EmptyState, Field, Input, Loading, Modal, PageHeader, Select, Table, Td, Textarea } from '../../components/ui'
import { FEATURES } from '../../lib/features'
import type { IncomeRecord, SalaryRecord } from '../../types'

export default function Income() {
  const [month, setMonth] = useState(currentMonth())
  const [editing, setEditing] = useState<IncomeRecord | 'new' | null>(null)
  const { data, isLoading } = useApi<IncomeRecord[]>('/income', { month })
  const del = useApiMutation((id: number) => api.delete(`/income/${id}`), { invalidate: ['/income', '/dashboard', '/plan-limits'], success: 'Income deleted' })
  const totals = Object.entries((data ?? []).reduce<Record<string, number>>((a, e) => ({ ...a, [e.currency]: (a[e.currency] ?? 0) + e.amount }), {}))

  return (
    <>
      <PageHeader title="Income" subtitle={totals.length ? `Total: ${totals.map(([c, t]) => money(t, c)).join(' · ')}` : 'Freelance work, bonuses, gifts and other money in.'}
        action={<><MonthPicker value={month} onChange={setMonth} /><Button onClick={() => setEditing('new')} className="w-full sm:w-auto"><Plus className="h-4 w-4" /> Add income</Button></>} />
      <LimitBanner module="income" label="income records" />
      {isLoading ? <Loading /> : !data?.length ? (
        <EmptyState icon={<TrendingUp className="h-10 w-10" />} title="No income this month" text="Track money coming in besides your salary." action={<Button onClick={() => setEditing('new')}>Add income</Button>} />
      ) : (
        <Table head={['Date', 'Source', 'Description', 'Amount', '']}>
          {data.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <Td className="whitespace-nowrap text-slate-500">{date(r.date)}</Td>
              <Td className="font-medium">{r.source}</Td>
              <Td className="text-slate-500">{r.description ?? '—'}</Td>
              <Td className="whitespace-nowrap font-semibold text-emerald-700">+{money(r.amount, r.currency)}</Td>
              <Td className="whitespace-nowrap text-right">
                <Button variant="ghost" size="sm" onClick={() => setEditing(r)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => confirm('Delete this income?') && del.mutate(r.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      {editing && <IncomeForm record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function IncomeForm({ record, onClose }: { record: IncomeRecord | null; onClose: () => void }) {
  const { user } = useAuth()
  const { data: salaries } = useApi<SalaryRecord[]>('/salary', undefined, FEATURES.salary && !record)
  const [suggestionDismissed, setSuggestionDismissed] = useState(false)
  const [form, setForm] = useState({
    source: record?.source ?? '', amount: record ? String(record.amount) : '', currency: record?.currency ?? user?.default_currency ?? 'USD',
    date: record?.date?.slice(0, 10) ?? today(), description: record?.description ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const lastSalary = salaries?.[0]
  const suggestedAmount = lastSalary ? (lastSalary.received_amount > 0 ? lastSalary.received_amount : lastSalary.expected_amount) : 0
  const save = useApiMutation((body: object) => (record ? api.patch(`/income/${record.id}`, body) : api.post('/income', body)),
    { invalidate: ['/income', '/dashboard', '/plan-limits'], success: record ? 'Income updated' : 'Income added', onSuccess: onClose, onError: (e) => { setErrors(fieldErrors(e)) } })

  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate({ ...form, amount: Number(form.amount), description: form.description || null }) }

  return (
    <Modal open onClose={onClose} title={record ? 'Edit income' : 'Add income'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Source" error={errors.source}><Input value={form.source} onChange={set('source')} required autoFocus placeholder="e.g. Freelance project" /></Field>
        {!record && lastSalary && suggestedAmount > 0 && !suggestionDismissed && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
            <span>Last salary ({monthLabel(lastSalary.month)}): {money(suggestedAmount, lastSalary.currency)}</span>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => {
                setForm({ ...form, amount: String(suggestedAmount), currency: lastSalary.currency, source: form.source || 'Salary' })
                setSuggestionDismissed(true)
              }}>Use this amount</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setSuggestionDismissed(true)}>Ignore</Button>
            </div>
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2"><Field label="Amount" error={errors.amount}><Input type="number" step="0.01" min="0.01" value={form.amount} onChange={set('amount')} required /></Field></div>
          <Field label="Currency"><Select value={form.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        </div>
        <Field label="Date" error={errors.date}><Input type="date" value={form.date} onChange={set('date')} required /></Field>
        <Field label="Description (optional)"><Textarea value={form.description} onChange={set('description')} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>{record ? 'Save changes' : 'Add income'}</Button>
        </div>
      </form>
    </Modal>
  )
}
