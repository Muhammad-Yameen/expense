import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { homeFor, useAuth } from '../../auth/AuthContext'
import { errorMessage, fieldErrors } from '../../lib/api'
import { COUNTRIES, CURRENCIES } from '../../lib/format'
import { Alert, Button, Field, Input, Select } from '../../components/ui'
import AuthShell from './AuthShell'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    name: '', email: '', password: '', password_confirmation: '', country: 'PK', default_currency: 'PKR',
    mobile_number: '', referral_code: params.get('ref') ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true); setError(''); setErrors({})
    try {
      const body = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''))
      const user = await register(body)
      navigate(homeFor(user), { replace: true })
    } catch (err) {
      setErrors(fieldErrors(err)); setError(errorMessage(err))
    } finally { setLoading(false) }
  }

  return (
    <AuthShell title="Create your account" subtitle="Free forever. Go Premium any time."
      footer={<>Already have an account? <Link to="/login" className="font-medium text-brand-700">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Full name" error={errors.name}><Input value={form.name} onChange={set('name')} required autoFocus /></Field>
        <Field label="Email" error={errors.email}><Input type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Password" error={errors.password}><Input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required minLength={8} /></Field>
          <Field label="Confirm" ><Input type="password" autoComplete="new-password" value={form.password_confirmation} onChange={set('password_confirmation')} required /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Country" error={errors.country}>
            <Select value={form.country} onChange={set('country')}>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select>
          </Field>
          <Field label="Main currency" error={errors.default_currency}>
            <Select value={form.default_currency} onChange={set('default_currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select>
          </Field>
        </div>
        <Field label="Mobile number (optional)" error={errors.mobile_number}><Input type="tel" value={form.mobile_number} onChange={set('mobile_number')} /></Field>
        <Field label="Referral code (optional)" error={errors.referral_code}><Input value={form.referral_code} onChange={set('referral_code')} className="uppercase" /></Field>
        <Button type="submit" loading={loading} className="w-full">Create account</Button>
      </form>
    </AuthShell>
  )
}
