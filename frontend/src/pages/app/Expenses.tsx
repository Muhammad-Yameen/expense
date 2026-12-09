import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Receipt, Trash2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { api, fieldErrors, isLimitError } from '../../lib/api'
import { CURRENCIES, currentMonth, date, money, today } from '../../lib/format'
import { useApi, useApiMutation, useCategories, usePaymentSources } from '../../lib/hooks'
import { LimitBanner, MonthPicker } from '../../components/finance'
import { Badge, Button, EmptyState, Field, Input, Loading, Modal, PageHeader, Select, Table, Td, Textarea } from '../../components/ui'
import type { Expense } from '../../types'

export default function Expenses() {
  const [month, setMonth] = useState(currentMonth())
  const [category, setCategory] = useState('')
  const [editing, setEditing] = useState<Expense | 'new' | null>(null)
  const { data, isLoading } = useApi<Expense[]>('/expenses', { month, category: category || undefined })
  const { data: cats } = useCategories()
  const del = useApiMutation((id: number) => api.delete(`/expenses/${id}`), { invalidate: ['/expenses', '/dashboard', '/plan-limits', '/payment-sources'], success: 'Expense deleted' })
  const toggle = useApiMutation((e: Expense) => api.patch(`/expenses/${e.id}`, { credit_card_settled: !e.credit_card_settled }), { invalidate: ['/expenses', '/dashboard', '/payment-sources'] })

  const totals = Object.entries((data ?? []).reduce<Record<string, number>>((a, e) => ({ ...a, [e.currency]: (a[e.currency] ?? 0) + e.amount }), {}))

  return (
    <>
      <PageHeader title="Expenses" subtitle={totals.length ? `Total: ${totals.map(([c, t]) => money(t, c)).join(' · ')}` : 'Everything you spent this month.'}
        action={<>
          <MonthPicker value={month} onChange={setMonth} />
          <Select value={category} onChange={(e) => setCategory(e.target.value)} className="min-w-0 flex-1 sm:w-40 sm:flex-none">
            <option value="">All categories</option>
            {cats?.map((c) => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}
          </Select>
          <Button onClick={() => setEditing('new')} className="shrink-0"><Plus className="h-4 w-4" /> Add expense</Button>
        </>} />
      <LimitBanner module="expenses" label="expenses" />
      {isLoading ? <Loading /> : !data?.length ? (
        <EmptyState icon={<Receipt className="h-10 w-10" />} title="No expenses this month" text="Add what you spend to see where your money goes." action={<Button onClick={() => setEditing('new')}>Add expense</Button>} />
      ) : (
        <Table head={['Date', 'Description', 'Category', 'Paid with', 'Amount', '']}>
          {data.map((e) => {
            const cat = cats?.find((c) => c.name === e.category)
            return (
              <tr key={e.id} className="hover:bg-slate-50">
                <Td className="whitespace-nowrap text-slate-500">{date(e.date)}</Td>
                <Td><p className="font-medium">{e.description}</p>{e.notes && <p className="text-xs text-slate-500">{e.notes}</p>}</Td>
                <Td><span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: cat?.color ?? '#94a3b8' }} />{cat?.icon} {e.category}</span></Td>
                <Td>
                  {e.payment_source?.name ?? '—'}
                  {e.payment_source?.type === 'credit_card' && (
                    <button className="ml-2" onClick={() => toggle.mutate(e)} title="Click to change">
                      {e.credit_card_settled ? <Badge color="green">Paid</Badge> : <Badge color="amber">Unpaid</Badge>}
                    </button>
                  )}
                </Td>
                <Td className="whitespace-nowrap font-semibold">{money(e.amount, e.currency)}</Td>
                <Td className="whitespace-nowrap text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(e)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => confirm('Delete this expense?') && del.mutate(e.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
                </Td>
              </tr>
            )
          })}
        </Table>
      )}
      {editing && <ExpenseForm expense={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function ExpenseForm({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const { user } = useAuth()
  const { data: cats } = useCategories()
  const { data: sources } = usePaymentSources()
  const [form, setForm] = useState({
    description: expense?.description ?? '', amount: expense ? String(expense.amount) : '', currency: expense?.currency ?? user?.default_currency ?? 'USD',
    date: expense?.date?.slice(0, 10) ?? today(), category: expense?.category ?? '', notes: expense?.notes ?? '',
    payment_source_id: expense ? String(expense.payment_source_id ?? '') : '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const defaultSource = sources?.find((s) => s.is_default)?.id
  const category = form.category || cats?.[0]?.name || ''
  const sourceId = form.payment_source_id === '' && !expense ? String(defaultSource ?? '') : form.payment_source_id

  const save = useApiMutation(
    (body: object) => (expense ? api.patch(`/expenses/${expense.id}`, body) : api.post('/expenses', body)),
    { invalidate: ['/expenses', '/dashboard', '/plan-limits', '/payment-sources'], success: expense ? 'Expense updated' : 'Expense added', onSuccess: onClose,
      onError: (e) => { setErrors(fieldErrors(e)); return isLimitError(e) ? (onClose(), false) : false } },
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate({ ...form, category, amount: Number(form.amount), notes: form.notes || null, payment_source_id: sourceId ? Number(sourceId) : null })
  }

  return (
    <Modal open onClose={onClose} title={expense ? 'Edit expense' : 'Add expense'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Description" error={errors.description}><Input value={form.description} onChange={set('description')} required autoFocus placeholder="e.g. Groceries" /></Field>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2"><Field label="Amount" error={errors.amount}><Input type="number" step="0.01" min="0.01" value={form.amount} onChange={set('amount')} required /></Field></div>
          <Field label="Currency"><Select value={form.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-1"><Field label="Date" error={errors.date}><Input type="date" value={form.date} onChange={set('date')} required /></Field></div>
          <div className="col-span-1"><Field label="Category" error={errors.category}>
            <Select value={category} onChange={set('category')}>{cats?.map((c) => <option key={c.id} value={c.name}>{c.icon} {c.name}</option>)}</Select>
          </Field>
        </div>
        </div>
        <Field label="Paid with">
          <Select value={sourceId} onChange={set('payment_source_id')}>
            <option value="">Not specified</option>
            {sources?.map((s) => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
          </Select>
        </Field>
        <Field label="Notes (optional)"><Textarea value={form.notes} onChange={set('notes')} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>{expense ? 'Save changes' : 'Add expense'}</Button>
        </div>
      </form>
    </Modal>
  )
}
