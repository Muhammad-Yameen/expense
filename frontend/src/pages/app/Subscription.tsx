import { useState } from 'react'
import { Check, Crown } from 'lucide-react'
import { api } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Alert, Button, Card, Field, Input, Loading, PageHeader, Textarea } from '../../components/ui'
import { FEATURES } from '../../lib/features'
import { useAuth } from '../../auth/AuthContext'
import type { ModuleLimit, PaymentContactSettings, Subscription as Sub, SubscriptionPlan, SubscriptionRequest } from '../../types'

const LABELS: Record<string, string> = { payment_sources: 'Payment methods' }
const PERIOD_LABEL: Record<string, string> = { monthly: 'per month', yearly: 'per year', lifetime: 'one-time' }

export default function Subscription() {
  const { user } = useAuth()
  const { data: current, isLoading } = useApi<{ plan: string; subscription: Sub | null }>('/subscriptions/current')
  const { data: plans } = useApi<SubscriptionPlan[]>('/subscription-plans')
  const { data: myRequests } = useApi<SubscriptionRequest[]>('/subscription-requests')
  const { data: contact } = useApi<PaymentContactSettings>('/public/payment-contact')
  const { data: limits } = useApi<Record<string, ModuleLimit>>('/plan-limits')
  const inv = ['/subscriptions', '/subscription-requests', '/plan-limits']
  const cancel = useApiMutation(() => api.post('/subscriptions/cancel'), { invalidate: inv, success: 'Subscription cancelled' })

  const [requesting, setRequesting] = useState<SubscriptionPlan | null>(null)

  if (isLoading) return <Loading />
  const sub = current?.subscription
  const pendingRequest = myRequests?.find((r) => r.status === 'pending' || r.status === 'approved')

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
              <p>{money(sub.price, sub.currency)} {PERIOD_LABEL[sub.billing_cycle]}</p>
              {sub.billing_cycle !== 'lifetime' && <p>Renews or ends on {date(sub.expires_at)}</p>}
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
          <div className="lg:col-span-2 space-y-4">
            {pendingRequest && (
              <Alert tone="blue">
                Your {pendingRequest.plan_name} request is {pendingRequest.status}. We'll contact you on WhatsApp/phone to arrange payment.
              </Alert>
            )}
            {!plans?.length ? <Alert tone="amber">Plans have not been set up yet. Please check back soon.</Alert> : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {plans.map((p) => (
                  <div key={p.id} className={`rounded-xl border bg-white p-6 shadow-sm ${p.key === 'yearly' ? 'border-2 border-brand-600' : 'border-slate-200'}`}>
                    <p className="font-semibold">{p.name}</p>
                    <p className="mt-3 text-3xl font-bold">{money(p.price, p.currency)}</p>
                    <p className="text-sm text-slate-500">{PERIOD_LABEL[p.key]}</p>
                    <ul className="mt-4 space-y-2 text-sm">{(p.features?.length ? p.features : ['Unlimited records', 'No ads']).map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 text-brand-600" />{f}</li>)}</ul>
                    <Button className="mt-6 w-full" disabled={!!pendingRequest} onClick={() => setRequesting(p)}>
                      {pendingRequest ? 'Request pending' : 'Request this plan'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {contact?.payment_instructions && <Alert tone="blue">{contact.payment_instructions}</Alert>}
          </div>
        )}
      </div>

      {requesting && (
        <RequestForm plan={requesting} defaultPhone={user?.mobile_number ?? ''} onClose={() => setRequesting(null)} message={contact?.request_message} />
      )}
    </>
  )
}

function RequestForm({ plan, defaultPhone, message, onClose }: { plan: SubscriptionPlan; defaultPhone: string; message?: string | null; onClose: () => void }) {
  const [phone, setPhone] = useState(defaultPhone)
  const [whatsapp, setWhatsapp] = useState(defaultPhone)
  const [note, setNote] = useState('')
  const [done, setDone] = useState(false)
  const submit = useApiMutation(() => api.post('/subscription-requests', { subscription_plan_id: plan.id, phone, whatsapp, message: note || undefined }), {
    invalidate: ['/subscription-requests'],
    onSuccess: () => setDone(true),
  })

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="space-y-3 text-center">
            <p className="text-lg font-semibold">Request submitted</p>
            <p className="text-sm text-slate-600">{message || "We'll contact you shortly to arrange payment."}</p>
            <Button className="mt-2 w-full" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit.mutate(undefined) }} className="space-y-4">
            <p className="text-lg font-semibold">Request {plan.name}</p>
            <Field label="Phone number"><Input value={phone} onChange={(e) => setPhone(e.target.value)} required /></Field>
            <Field label="WhatsApp number"><Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required /></Field>
            <Field label="Message (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything we should know?" /></Field>
            <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={submit.isPending}>Submit request</Button></div>
          </form>
        )}
      </div>
    </div>
  )
}
