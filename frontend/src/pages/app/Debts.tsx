import { useState, type FormEvent } from 'react'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CheckCircle2, Clock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { api, fieldErrors } from '../../lib/api'
import { CURRENCIES, date, money, today } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { LimitBanner, Totals } from '../../components/finance'
import { Badge, Button, EmptyState, Field, Input, Loading, Modal, PageHeader, Select, StatCard, Textarea, cx } from '../../components/ui'
import type { CurrencyTotal, Debt, DebtRepayment } from '../../types'

const statusBadge = { pending: <Badge color="amber">Pending</Badge>, partial: <Badge color="blue">Partly paid</Badge>, settled: <Badge color="green">Settled</Badge> }

function remainingTotals(list: Debt[]): CurrencyTotal[] {
  const map: Record<string, number> = {}
  for (const d of list) if (d.status !== 'settled') map[d.currency] = (map[d.currency] ?? 0) + d.amount - d.returned_amount
  return Object.entries(map).map(([currency, total]) => ({ currency, total }))
}

export default function Debts() {
  const [tab, setTab] = useState<'all' | 'owed' | 'owe'>('all')
  const [showSettled, setShowSettled] = useState(false)
  const [editing, setEditing] = useState<Debt | 'new' | null>(null)
  const [returning, setReturning] = useState<Debt | null>(null)
  const [viewingHistory, setViewingHistory] = useState<Debt | null>(null)
  const { data, isLoading } = useApi<Debt[]>('/debts')
  const inv = ['/debts', '/dashboard', '/plan-limits']
  const del = useApiMutation((id: number) => api.delete(`/debts/${id}`), { invalidate: inv, success: 'Debt deleted' })
  const settle = useApiMutation((id: number) => api.post(`/debts/${id}/settle`), { invalidate: inv, success: 'Marked as settled' })

  const list = (data ?? []).filter((d) => (tab === 'all' || d.type === tab) && (showSettled || d.status !== 'settled'))

  return (
    <>
      <PageHeader title="Debts" subtitle="Money you lent and money you borrowed." action={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add debt</Button>} />
      <LimitBanner module="debts" label="debts" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard label="People owe you" tone="sky" icon={<ArrowDownLeft className="h-4 w-4" />} value={<Totals items={remainingTotals((data ?? []).filter((d) => d.type === 'owed'))} />} />
        <StatCard label="You owe others" tone="amber" icon={<ArrowUpRight className="h-4 w-4" />} value={<Totals items={remainingTotals((data ?? []).filter((d) => d.type === 'owe'))} />} />
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {([['all', 'All'], ['owed', 'Owed to me'], ['owe', 'I owe']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={cx('rounded-md px-3 py-1.5 text-sm font-medium', tab === k ? 'bg-brand-700 text-white' : 'text-slate-600')}>{l}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={showSettled} onChange={(e) => setShowSettled(e.target.checked)} /> Show settled</label>
      </div>
      {isLoading ? <Loading /> : !list.length ? (
        <EmptyState icon={<ArrowLeftRight className="h-10 w-10" />} title="Nothing here" text="Add money you lent to someone, or borrowed from them." action={<Button onClick={() => setEditing('new')}>Add debt</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((d) => {
            const pct = Math.round((d.returned_amount / d.amount) * 100)
            return (
              <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{d.person_name}</p>
                    <p className="text-xs text-slate-500">{d.type === 'owed' ? 'Owes you' : 'You owe'} · {date(d.date)}</p>
                  </div>
                  {statusBadge[d.status]}
                </div>
                <p className={cx('mt-4 text-2xl font-semibold', d.type === 'owed' ? 'text-sky-700' : 'text-amber-700')}>{money(d.amount - d.returned_amount, d.currency)}</p>
                <p className="text-xs text-slate-500">left of {money(d.amount, d.currency)}</p>
                <div className="mt-3 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${pct}%` }} /></div>
                {d.reason && <p className="mt-3 text-sm text-slate-600">{d.reason}</p>}
                <div className="mt-4 flex flex-wrap gap-1 border-t border-slate-100 pt-3">
                  {d.status !== 'settled' && <>
                    <Button size="sm" variant="secondary" onClick={() => setReturning(d)}>Record payment</Button>
                    <Button size="sm" variant="ghost" onClick={() => settle.mutate(d.id)}><CheckCircle2 className="h-4 w-4" /> Settle</Button>
                  </>}
                  {d.returned_amount > 0 && <Button size="sm" variant="ghost" onClick={() => setViewingHistory(d)}><Clock className="h-4 w-4" /> History</Button>}
                  <span className="flex-1" />
                  <Button size="sm" variant="ghost" onClick={() => setEditing(d)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => confirm('Delete this debt?') && del.mutate(d.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {editing && <DebtForm debt={editing === 'new' ? null : editing} defaultType={tab === 'owe' ? 'owe' : 'owed'} onClose={() => setEditing(null)} />}
      {returning && <ReturnForm debt={returning} onClose={() => setReturning(null)} />}
      {viewingHistory && <RepaymentHistory debt={viewingHistory} onClose={() => setViewingHistory(null)} />}
    </>
  )
}

function RepaymentHistory({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const { data, isLoading } = useApi<DebtRepayment[]>(`/debts/${debt.id}/repayments`)
  return (
    <Modal open onClose={onClose} title={`Repayment history — ${debt.person_name}`}>
      {isLoading ? <Loading /> : !data?.length ? (
        <p className="text-sm text-slate-500">No repayments recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {data.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <div>
                <p className="text-sm font-medium">{money(r.amount, debt.currency)}</p>
                <p className="text-xs text-slate-500">{date(r.date)}{r.note ? ` · ${r.note}` : ''}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="flex justify-end pt-4"><Button variant="secondary" onClick={onClose}>Close</Button></div>
    </Modal>
  )
}

function DebtForm({ debt, defaultType, onClose }: { debt: Debt | null; defaultType: Debt['type']; onClose: () => void }) {
  const { user } = useAuth()
  const [form, setForm] = useState({
    person_name: debt?.person_name ?? '', type: debt?.type ?? defaultType, amount: debt ? String(debt.amount) : '',
    currency: debt?.currency ?? user?.default_currency ?? 'USD', date: debt?.date?.slice(0, 10) ?? today(), reason: debt?.reason ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const save = useApiMutation((body: object) => (debt ? api.patch(`/debts/${debt.id}`, body) : api.post('/debts', body)),
    { invalidate: ['/debts', '/dashboard', '/plan-limits'], success: debt ? 'Debt updated' : 'Debt added', onSuccess: onClose, onError: (e) => { setErrors(fieldErrors(e)) } })
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate({ ...form, amount: Number(form.amount), reason: form.reason || null }) }

  return (
    <Modal open onClose={onClose} title={debt ? 'Edit debt' : 'Add debt'}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {([['owed', 'They owe me'], ['owe', 'I owe them']] as const).map(([k, l]) => (
            <button type="button" key={k} onClick={() => setForm({ ...form, type: k })}
              className={cx('rounded-lg border px-3 py-2.5 text-sm font-medium', form.type === k ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-600')}>{l}</button>
          ))}
        </div>
        <Field label="Person" error={errors.person_name}><Input value={form.person_name} onChange={set('person_name')} required autoFocus /></Field>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2"><Field label="Amount" error={errors.amount}><Input type="number" step="0.01" min="0.01" value={form.amount} onChange={set('amount')} required /></Field></div>
          <Field label="Currency"><Select value={form.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        </div>
        <Field label="Date" error={errors.date}><Input type="date" value={form.date} onChange={set('date')} required /></Field>
        <Field label="Reason (optional)"><Textarea value={form.reason} onChange={set('reason')} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>{debt ? 'Save changes' : 'Add debt'}</Button>
        </div>
      </form>
    </Modal>
  )
}

function ReturnForm({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const left = debt.amount - debt.returned_amount
  const [amount, setAmount] = useState(String(left))
  const [note, setNote] = useState('')
  const save = useApiMutation((body: { amount: number; note: string | null }) => api.post(`/debts/${debt.id}/return`, body), { invalidate: ['/debts', '/dashboard'], success: 'Payment recorded', onSuccess: onClose })
  return (
    <Modal open onClose={onClose} title={`Record a payment ${debt.type === 'owed' ? 'from' : 'to'} ${debt.person_name}`}>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate({ amount: Number(amount), note: note || null }) }} className="space-y-4">
        <p className="text-sm text-slate-600">{money(left, debt.currency)} is still outstanding.</p>
        <Field label={`Amount paid (${debt.currency})`}><Input type="number" step="0.01" min="0.01" max={left} value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus /></Field>
        <Field label="Note (optional)"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Paid via bank transfer" /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Record payment</Button>
        </div>
      </form>
    </Modal>
  )
}
