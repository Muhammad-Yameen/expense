import { useState, type FormEvent } from 'react'
import { Copy, Gift } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { api, errorMessage, fieldErrors } from '../../lib/api'
import { COUNTRIES, CURRENCIES, date, money } from '../../lib/format'
import { useApi } from '../../lib/hooks'
import { useToast } from '../../components/Toast'
import { Badge, Button, Card, Field, Input, PageHeader, Select } from '../../components/ui'

interface Referrals {
  referral_code: string; total_referrals: number; totals_by_currency: { currency: string; total: number }[]
  earnings: { id: number; bonus_amount: number; bonus_percent: number; currency: string; status: string; created_at: string; referred_user_name: string }[]
}

export default function Profile() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: user?.name ?? '', default_currency: user?.default_currency ?? 'USD', country: user?.country ?? '', mobile_number: user?.mobile_number ?? '' })
  const [pw, setPw] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<'' | 'profile' | 'pw'>('')
  const { data: refs } = useApi<Referrals>('/profile/referrals')
  const link = `${location.origin}/register?ref=${user?.referral_code}`

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault(); setSaving('profile')
    try { const { data } = await api.patch('/profile', { ...form, country: form.country || null, mobile_number: form.mobile_number || null }); setUser(data); toast('Profile saved') }
    catch (err) { toast(errorMessage(err), 'error') } finally { setSaving('') }
  }
  const savePw = async (e: FormEvent) => {
    e.preventDefault(); setSaving('pw'); setErrors({})
    try { await api.put('/profile/password', pw); setPw({ current_password: '', password: '', password_confirmation: '' }); toast('Password changed') }
    catch (err) { setErrors(fieldErrors(err)); toast(errorMessage(err), 'error') } finally { setSaving('') }
  }

  return (
    <>
      <PageHeader title="Profile" subtitle={user?.email} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Your details">
          <form onSubmit={saveProfile} className="space-y-4">
            <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Main currency" hint="Used for new records and charts.">
                <Select value={form.default_currency} onChange={(e) => setForm({ ...form, default_currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select>
              </Field>
              <Field label="Country" hint="Sets your subscription price.">
                <Select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}><option value="">—</option>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</Select>
              </Field>
            </div>
            <Field label="Mobile number"><Input value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} /></Field>
            <Button type="submit" loading={saving === 'profile'}>Save details</Button>
          </form>
        </Card>
        <Card title="Change password">
          <form onSubmit={savePw} className="space-y-4">
            <Field label="Current password" error={errors.current_password}><Input type="password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} required /></Field>
            <Field label="New password" error={errors.password} hint="At least 8 characters."><Input type="password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} required minLength={8} /></Field>
            <Field label="Confirm new password"><Input type="password" value={pw.password_confirmation} onChange={(e) => setPw({ ...pw, password_confirmation: e.target.value })} required /></Field>
            <Button type="submit" loading={saving === 'pw'}>Change password</Button>
          </form>
        </Card>
        <Card title={<span className="flex items-center gap-2"><Gift className="h-4 w-4 text-brand-700" /> Invite friends</span>} className="lg:col-span-2">
          <p className="text-sm text-slate-600">When someone signs up with your code and subscribes, you earn a bonus on their payment.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="rounded-lg border border-dashed border-brand-600 bg-brand-50 px-4 py-2 font-mono text-lg font-semibold tracking-widest text-brand-800">{user?.referral_code}</span>
            <Button variant="secondary" onClick={() => { navigator.clipboard.writeText(link); toast('Invite link copied') }}><Copy className="h-4 w-4" /> Copy invite link</Button>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Friends who subscribed</p><p className="text-xl font-semibold">{refs?.total_referrals ?? 0}</p></div>
            <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Total earned</p><p className="text-xl font-semibold">{refs?.totals_by_currency.length ? refs.totals_by_currency.map((t) => money(t.total, t.currency)).join(' · ') : '0'}</p></div>
          </div>
          {!!refs?.earnings.length && (
            <ul className="mt-4 divide-y divide-slate-100 text-sm">
              {refs.earnings.map((e) => (
                <li key={e.id} className="flex items-center justify-between py-2">
                  <span>{e.referred_user_name} <span className="text-slate-400">· {date(e.created_at)}</span></span>
                  <span className="flex items-center gap-2">{money(e.bonus_amount, e.currency)} <Badge color={e.status === 'paid' ? 'green' : e.status === 'cancelled' ? 'red' : 'amber'}>{e.status}</Badge></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
