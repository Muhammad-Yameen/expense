import { useState } from 'react'
import { api } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Badge, Button, EmptyState, Loading, PageHeader, Pager, Select, Table, Td } from '../../components/ui'
import type { Paginated, Subscription } from '../../types'

export default function SubscriptionsAdmin() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const { data, isLoading } = useApi<Paginated<Subscription>>('/admin/subscriptions', { status: status || undefined, page })
  const cancel = useApiMutation((id: number) => api.post(`/admin/subscriptions/${id}/cancel`), { invalidate: ['/admin'], success: 'Subscription cancelled' })

  return (
    <>
      <PageHeader title="Subscriptions" action={<Select className="w-full sm:w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
        <option value="">All statuses</option><option value="active">Active</option><option value="cancelled">Cancelled</option><option value="expired">Expired</option>
      </Select>} />
      {isLoading || !data ? <Loading /> : !data.data.length ? <EmptyState title="No subscriptions yet" /> : (
        <>
          <Table head={['User', 'Plan', 'Price', 'Status', 'Started', 'Ends', '']}>
            {data.data.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <Td><p className="font-medium">{s.user?.name ?? 'Deleted user'}</p><p className="text-xs text-slate-500">{s.user?.email}</p></Td>
                <Td className="capitalize">{s.billing_cycle} <span className="text-xs text-slate-400">({s.country_code})</span></Td>
                <Td>{money(s.price, s.currency)}</Td>
                <Td><Badge color={s.status === 'active' ? 'green' : s.status === 'cancelled' ? 'red' : 'gray'}>{s.status}</Badge></Td>
                <Td className="text-slate-500">{date(s.started_at)}</Td>
                <Td className="text-slate-500">{date(s.expires_at)}</Td>
                <Td className="text-right">{s.status === 'active' && <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => confirm('Cancel this subscription?') && cancel.mutate(s.id)}>Cancel</Button>}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.current_page} last={data.last_page} onChange={setPage} />
        </>
      )}
    </>
  )
}
