import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, errorMessage } from '../../lib/api'
import { Alert, Button, Field, Input } from '../../components/ui'
import AuthShell from './AuthShell'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState<{ tone: 'green' | 'red'; text: string } | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true); setMsg(null)
    try {
      const { data } = await api.post('/auth/reset-password', { token, email, password, password_confirmation: confirm })
      setMsg({ tone: 'green', text: data.message })
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) { setMsg({ tone: 'red', text: errorMessage(err) }) } finally { setLoading(false) }
  }

  if (!token) {
    return <AuthShell title="Link not valid" subtitle="This reset link is missing its token."><Link to="/forgot-password" className="text-brand-700">Request a new link</Link></AuthShell>
  }

  return (
    <AuthShell title="Choose a new password" footer={<Link to="/login" className="font-medium text-brand-700">Back to log in</Link>}>
      <form onSubmit={submit} className="space-y-4">
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
        <Field label="New password" hint="At least 8 characters."><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></Field>
        <Field label="Confirm new password"><Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></Field>
        <Button type="submit" loading={loading} className="w-full">Reset password</Button>
      </form>
    </AuthShell>
  )
}
