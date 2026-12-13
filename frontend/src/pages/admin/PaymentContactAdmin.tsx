import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Button, Card, Field, Input, Loading, PageHeader, Textarea } from '../../components/ui'
import type { PaymentContactSettings } from '../../types'

export default function PaymentContactAdmin() {
  const { data, isLoading } = useApi<PaymentContactSettings>('/admin/payment-contact-settings')
  const [f, setF] = useState<PaymentContactSettings | null>(null)
  useEffect(() => { if (data) setF(data) }, [data])
  const save = useApiMutation((b: PaymentContactSettings) => api.put('/admin/payment-contact-settings', b), {
    invalidate: ['/admin/payment-contact-settings', '/public/payment-contact'],
    success: 'Payment contact settings saved',
  })
  if (isLoading || !f) return <Loading />

  const set = (k: keyof PaymentContactSettings) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value || null })

  return (
    <>
      <PageHeader title="Payment & contact" subtitle="Shown to users requesting a plan — how to pay and how we'll reach them back." />
      <Card className="max-w-xl">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(f) }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone"><Input value={f.phone ?? ''} onChange={set('phone')} /></Field>
            <Field label="WhatsApp"><Input value={f.whatsapp ?? ''} onChange={set('whatsapp')} /></Field>
          </div>
          <Field label="Email"><Input type="email" value={f.email ?? ''} onChange={set('email')} /></Field>
          <Field label="Payment link" hint="A payment page URL you can send users, if you have one."><Input value={f.payment_link ?? ''} onChange={set('payment_link')} placeholder="https://..." /></Field>
          <Field label="Payment instructions" hint="How to pay — shown on the request screen."><Textarea value={f.payment_instructions ?? ''} onChange={set('payment_instructions')} /></Field>
          <Field label="Bank transfer details" hint="Account name/number, bank, etc."><Textarea value={f.bank_details ?? ''} onChange={set('bank_details')} /></Field>
          <Field label="Message after requesting" hint="Shown to the user right after they submit a request."><Textarea value={f.request_message ?? ''} onChange={set('request_message')} placeholder="Thanks! We'll contact you on WhatsApp shortly to arrange payment." /></Field>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </form>
      </Card>
    </>
  )
}
