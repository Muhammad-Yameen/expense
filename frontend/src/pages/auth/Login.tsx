import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { homeFor, useAuth } from '../../auth/AuthContext'
import { errorMessage } from '../../lib/api'
import { Alert, Button, Field, Input } from '../../components/ui'
import AuthShell from './AuthShell'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const user = await login(email, password)
      const from = (location.state as { from?: string } | null)?.from
      const allowed = from && (user.role === 'admin' ? from.startsWith('/admin') : from.startsWith('/app'))
      navigate(allowed ? from : homeFor(user), { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally { setLoading(false) }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to your account."
      footer={<>New here? <Link to="/register" className="font-medium text-brand-700">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Email"><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></Field>
        <Field label="Password"><Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
        <div className="flex justify-end"><Link to="/forgot-password" className="text-sm text-brand-700">Forgot password?</Link></div>
        <Button type="submit" loading={loading} className="w-full">Log in</Button>
      </form>
    </AuthShell>
  )
}
