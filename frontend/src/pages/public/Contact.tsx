import { useState, type FormEvent } from 'react'
import { Mail, MessageSquare } from 'lucide-react'
import { api, errorMessage, fieldErrors } from '../../lib/api'
import { useSeo } from '../../lib/useSeo'
import { Alert, Button, Field, Input, Textarea } from '../../components/ui'

export default function Contact() {
  useSeo('contact', 'Contact — Expense Manager')
  const empty = { name: '', email: '', subject: '', message: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<{ tone: 'green' | 'red'; text: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true); setErrors({}); setStatus(null)
    try {
      const { data } = await api.post('/public/contact', form)
      setStatus({ tone: 'green', text: data.message }); setForm(empty)
    } catch (err) {
      setErrors(fieldErrors(err)); setStatus({ tone: 'red', text: errorMessage(err) })
    } finally { setLoading(false) }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-4 py-20 md:grid-cols-5">
      <div className="md:col-span-2">
        <h1 className="text-4xl font-bold tracking-tight">Get in touch</h1>
        <p className="mt-4 text-slate-600">Questions, feedback or a feature you'd like? Send us a message and we'll reply by email.</p>
        <div className="mt-8 space-y-4 text-sm text-slate-600">
          <p className="flex items-center gap-3"><Mail className="h-5 w-5 text-brand-700" /> We usually reply within one working day.</p>
          <p className="flex items-center gap-3"><MessageSquare className="h-5 w-5 text-brand-700" /> Every message is read by a person.</p>
        </div>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:col-span-3">
        {status && <Alert tone={status.tone}>{status.text}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" error={errors.name}><Input value={form.name} onChange={set('name')} required /></Field>
          <Field label="Email" error={errors.email}><Input type="email" value={form.email} onChange={set('email')} required /></Field>
        </div>
        <Field label="Subject" error={errors.subject}><Input value={form.subject} onChange={set('subject')} required /></Field>
        <Field label="Message" error={errors.message}><Textarea rows={5} value={form.message} onChange={set('message')} required /></Field>
        <Button type="submit" loading={loading} className="w-full">Send message</Button>
      </form>
    </div>
  )
}
