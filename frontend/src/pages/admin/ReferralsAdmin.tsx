import { useState } from 'react'
import { api } from '../../lib/api'
import { date, money } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { EmptyState, Loading, PageHeader, Pager, Select, Table, Td } from '../../components/ui'
import type { Paginated } from '../../types'

interface Earning {
  id: number; bonus_percent: number; subscription_price: number; bonus_amount: number; currency: string; status: string; created_at: string
  referrer?: { name: string; email: string }; referred_user?: { name: string; email: string }
}

export default function ReferralsAdmin() {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useApi<Paginated<Earning>>('/admin/referrals', { page })
  const update = useApiMutation((v: { id: number; status: string }) => api.patch(`/admin/referrals/${v.id}`, { status: v.status }), { invalidate: ['/admin'], success: 'Payout status updated' })
  return (
    <>
      <PageHeader title="Referral payouts" subtitle="Bonuses earned when a referred friend subscribes. Mark them paid once you send the money." />
      {isLoading || !data ? <Loading /> : !data.data.length ? <EmptyState title="No referral earnings yet" /> : (
        <>
          <Table head={['Referrer', 'Referred user', 'Subscription', 'Bonus', 'Date', 'Status']}>
            {data.data.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <Td><p className="font-medium">{e.referrer?.name ?? 'Deleted'}</p><p className="text-xs text-slate-500">{e.referrer?.email}</p></Td>
                <Td>{e.referred_user?.name ?? 'Deleted'}</Td>
                <Td>{money(e.subscription_price, e.currency)}</Td>
                <Td className="font-semibold">{money(e.bonus_amount, e.currency)} <span className="text-xs font-normal text-slate-400">({e.bonus_percent}%)</span></Td>
                <Td className="text-slate-500">{date(e.created_at)}</Td>
                <Td>
                  <Select className="w-32 py-1" value={e.status} onChange={(ev) => update.mutate({ id: e.id, status: ev.target.value })}>
                    <option value="pending">Pending</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option>
                  </Select>
                </Td>
              </tr>
            ))}
          </Table>
          <Pager page={data.current_page} last={data.last_page} onChange={setPage} />
        </>
      )}
    </>
  )
}
