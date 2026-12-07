import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../../lib/api'
import { Alert, Button, Field, Input } from '../../components/ui'
import AuthShell from './AuthShell'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<{ tone: 'green' | 'red'; text: string } | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true); setMsg(null)
    try {
      const { data } = await api.post('/auth/forgot-password', { email })
      setMsg({ tone: 'green', text: data.message })
    } catch (err) { setMsg({ tone: 'red', text: errorMessage(err) }) } finally { setLoading(false) }
  }

  return (
    <AuthShell title="Reset your password" subtitle="We'll email you a link to choose a new password."
      footer={<Link to="/login" className="font-medium text-brand-700">Back to log in</Link>}>
      <form onSubmit={submit} className="space-y-4">
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></Field>
        <Button type="submit" loading={loading} className="w-full">Send reset link</Button>
      </form>
    </AuthShell>
  )
}
