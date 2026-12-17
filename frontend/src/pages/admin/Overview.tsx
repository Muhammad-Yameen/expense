import { Link } from 'react-router-dom'
import { Crown, Inbox, Receipt, Star, Users, Gift } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { date, monthLabel, money } from '../../lib/format'
import { useApi } from '../../lib/hooks'
import { Badge, Card, Loading, PageHeader, StatCard } from '../../components/ui'
import type { Subscription } from '../../types'

interface Stats {
  total_users: number; total_admins: number; new_users_this_month: number; active_subscriptions: number; total_subscriptions: number
  revenue_by_currency: { currency: string; total: number }[]; total_referrals: number; pending_referral_payouts: number
  new_contact_messages: number; total_ratings: number; average_rating: number; total_expenses_logged: number; signups_by_month: { month: string; users: number }[]
  recent_subscriptions: Subscription[]; recent_users: { id: number; name: string; email: string; role: string; created_at: string }[]
}

export default function Overview() {
  const { data, isLoading } = useApi<Stats>('/admin/stats')
  if (isLoading || !data) return <Loading />
  return (
    <>
      <PageHeader title="Admin overview" subtitle="How the product is doing." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Users" icon={<Users className="h-4 w-4" />} value={data.total_users} sub={`${data.new_users_this_month} new this month · ${data.total_admins} admins`} />
        <StatCard label="Active subscriptions" tone="amber" icon={<Crown className="h-4 w-4" />} value={data.active_subscriptions} sub={`${data.total_subscriptions} all time`} />
        <StatCard label="Revenue (all time)" tone="violet" icon={<Receipt className="h-4 w-4" />} value={data.revenue_by_currency.length ? <span className="flex flex-col text-xl">{data.revenue_by_currency.map((r) => <span key={r.currency}>{money(r.total, r.currency)}</span>)}</span> : '0'} />
        <StatCard label="New messages" tone="sky" icon={<Inbox className="h-4 w-4" />} value={data.new_contact_messages} sub={<Link to="/admin/contacts" className="text-brand-700">Open inbox</Link>} />
        <StatCard label="App rating" tone="amber" icon={<Star className="h-4 w-4" />} value={data.total_ratings ? `${data.average_rating} ★` : '—'} sub={<Link to="/admin/ratings" className="text-brand-700">{data.total_ratings} rating{data.total_ratings === 1 ? '' : 's'}</Link>} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Sign-ups, last 6 months" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={data.signups_by_month.map((m) => ({ ...m, label: monthLabel(m.month).slice(0, 3) }))}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} /><stop offset="100%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} width={30} />
              <Tooltip />
              <Area type="monotone" dataKey="users" name="New users" stroke="#4f46e5" fill="url(#g)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
        <Card title="At a glance">
          <ul className="space-y-3 text-sm">
            <li className="flex justify-between"><span className="text-slate-500">Expenses logged</span><span className="font-medium">{data.total_expenses_logged}</span></li>
            <li className="flex justify-between"><span className="text-slate-500 flex items-center gap-1"><Gift className="h-3.5 w-3.5" /> Referrals</span><span className="font-medium">{data.total_referrals}</span></li>
            <li className="flex justify-between"><span className="text-slate-500">Payouts pending</span><span className="font-medium">{data.pending_referral_payouts}</span></li>
          </ul>
        </Card>
        <Card title="Newest users" action={<Link to="/admin/users" className="text-sm text-brand-700">All users</Link>}>
          <ul className="divide-y divide-slate-100 text-sm">
            {data.recent_users.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-2">
                <span className="min-w-0"><p className="truncate font-medium">{u.name}</p><p className="truncate text-xs text-slate-500">{u.email}</p></span>
                {u.role === 'admin' ? <Badge color="teal">Admin</Badge> : <span className="text-xs text-slate-400">{date(u.created_at)}</span>}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Latest subscriptions" className="lg:col-span-2" action={<Link to="/admin/subscriptions" className="text-sm text-brand-700">All subscriptions</Link>}>
          {data.recent_subscriptions.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {data.recent_subscriptions.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2">
                  <span>{s.user?.name ?? 'Deleted user'} <span className="text-slate-400">· {s.billing_cycle}</span></span>
                  <span className="flex items-center gap-2">{money(s.price, s.currency)} <Badge color={s.status === 'active' ? 'green' : 'gray'}>{s.status}</Badge></span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No subscriptions yet.</p>}
        </Card>
      </div>
    </>
  )
}
