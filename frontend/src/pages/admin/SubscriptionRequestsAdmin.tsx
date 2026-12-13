import { useState } from 'react'
import { MessageCircle, Phone } from 'lucide-react'
import { api } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Badge, Button, ConfirmButton, Field, Input, Loading, Modal, PageHeader, Select, Table, Td, Textarea } from '../../components/ui'
import type { Paginated, SubscriptionRequest } from '../../types'

const STATUS_COLOR: Record<string, 'gray' | 'amber' | 'red' | 'green'> = {
  pending: 'amber', approved: 'amber', rejected: 'red', activated: 'green',
}

export default function SubscriptionRequestsAdmin() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [active, setActive] = useState<SubscriptionRequest | null>(null)
  const { data, isLoading } = useApi<Paginated<SubscriptionRequest>>('/admin/subscription-requests', { status: status || undefined, page })

  return (
    <>
      <PageHeader title="Subscription requests" subtitle={data ? `${data.total} requests` : undefined} action={
        <Select className="w-full sm:w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="activated">Activated</option>
        </Select>
      } />
      {isLoading || !data ? <Loading /> : !data.data.length ? (
        <p className="text-sm text-slate-500">No subscription requests yet.</p>
      ) : (
        <>
          <Table head={['User', 'Plan', 'Contact', 'Requested', 'Status', '']}>
            {data.data.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setActive(r)}>
                <Td><p className="font-medium">{r.user?.name ?? 'Deleted user'}</p><p className="text-xs text-slate-500">{r.user?.email}</p></Td>
                <Td><p>{r.plan_name}</p><p className="text-xs text-slate-500">{money(r.price, r.currency)}</p></Td>
                <Td className="text-slate-500">{r.phone}</Td>
                <Td className="text-slate-500">{date(r.created_at)}</Td>
                <Td><Badge color={STATUS_COLOR[r.status]}>{r.status}</Badge></Td>
                <Td className="text-right"><Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setActive(r) }}>View</Button></Td>
              </tr>
            ))}
          </Table>
        </>
      )}
      {active && <RequestDetail request={active} onClose={() => setActive(null)} />}
    </>
  )
}

function RequestDetail({ request, onClose }: { request: SubscriptionRequest; onClose: () => void }) {
  const [notes, setNotes] = useState(request.admin_notes ?? '')
  const [paymentMethod, setPaymentMethod] = useState(request.payment_method ?? '')
  const [paymentReference, setPaymentReference] = useState(request.payment_reference ?? '')
  const [startedAt, setStartedAt] = useState('')
  const [expiresAt, setExpiresAt] = useState('')

  const invalidate = ['/admin/subscription-requests', '/admin/subscriptions']
  const update = useApiMutation((b: object) => api.patch(`/admin/subscription-requests/${request.id}`, b), { invalidate, success: 'Request updated', onSuccess: onClose })
  const activate = useApiMutation((b: object) => api.post(`/admin/subscription-requests/${request.id}/activate`, b), { invalidate, success: 'Subscription activated', onSuccess: onClose })

  const saveNotes = () => update.mutate({ admin_notes: notes, payment_method: paymentMethod || null, payment_reference: paymentReference || null })
  const approve = () => update.mutate({ status: 'approved' })
  const reject = () => update.mutate({ status: 'rejected' })
  const doActivate = () => activate.mutate({
    started_at: startedAt || undefined,
    expires_at: expiresAt || undefined,
    payment_method: paymentMethod || undefined,
    payment_reference: paymentReference || undefined,
  })

  return (
    <Modal open onClose={onClose} title={`${request.plan_name} request`} wide>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div><p className="font-medium">{request.user?.name}</p><p className="text-sm text-slate-500">{request.user?.email}</p></div>
          <Badge color={STATUS_COLOR[request.status]}>{request.status}</Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
          <div><p className="text-slate-500">Plan</p><p className="font-medium">{request.plan_name} — {money(request.price, request.currency)}</p></div>
          <div><p className="text-slate-500">Requested</p><p className="font-medium">{date(request.created_at)}</p></div>
          <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-400" /><a className="text-brand-700 hover:underline" href={`tel:${request.phone}`}>{request.phone}</a></div>
          <div className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-slate-400" /><a className="text-brand-700 hover:underline" href={`https://wa.me/${request.whatsapp.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer">{request.whatsapp}</a></div>
        </div>

        {request.message && <Field label="User's message"><p className="rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-700">{request.message}</p></Field>}

        <Field label="Admin notes"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal notes, payment follow-up, etc." /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Payment method" hint="e.g. bank transfer, JazzCash"><Input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} /></Field>
          <Field label="Payment reference" hint="Transaction ID, receipt #, etc."><Input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} /></Field>
        </div>
        <Button variant="secondary" size="sm" onClick={saveNotes} loading={update.isPending}>Save notes</Button>

        {request.status === 'activated' ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            Activated {request.activated_at && date(request.activated_at)}
            {request.user_subscription && <> — expires {date(request.user_subscription.expires_at)}</>}
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              {request.status === 'pending' && <Button variant="secondary" onClick={approve} loading={update.isPending}>Approve</Button>}
              {request.status !== 'rejected' && (
                <ConfirmButton onConfirm={reject} message="Reject this request?" loading={update.isPending}>Reject</ConfirmButton>
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-medium">Activate subscription</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Start date" hint="Defaults to now"><Input type="date" value={startedAt} onChange={(e) => setStartedAt(e.target.value)} /></Field>
                <Field label="Expiry date" hint={request.plan_key === 'lifetime' ? 'Leave blank — lifetime never expires' : 'Leave blank to use the plan duration'}>
                  <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
                </Field>
              </div>
              <Button onClick={doActivate} loading={activate.isPending}>Activate</Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
