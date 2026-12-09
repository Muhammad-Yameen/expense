import { useState } from 'react'
import { Search, Shield, ShieldOff, Trash2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { api } from '../../lib/api'
import { date } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Badge, Button, Input, Loading, PageHeader, Pager, Select, Table, Td } from '../../components/ui'
import type { Paginated, Subscription, User } from '../../types'

type Row = User & { expenses_count: number; subscription: Subscription | null }

export default function UsersAdmin() {
  const { user: me } = useAuth()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const { data, isLoading } = useApi<Paginated<Row>>('/admin/users', { search: search || undefined, role: role || undefined, page })
  const setRoleM = useApiMutation((v: { id: number; role: string }) => api.patch(`/admin/users/${v.id}`, { role: v.role }), { invalidate: ['/admin'], success: 'Role updated' })
  const del = useApiMutation((id: number) => api.delete(`/admin/users/${id}`), { invalidate: ['/admin'], success: 'User deleted' })

  return (
    <>
      <PageHeader title="Users" subtitle={data ? `${data.total} accounts` : undefined} action={<>
        <div className="relative w-full sm:w-auto"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><Input className="w-full pl-9 sm:w-64" placeholder="Search name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} /></div>
        <Select className="w-full sm:w-36" value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }}><option value="">All roles</option><option value="admin">Admins</option><option value="user">Users</option></Select>
      </>} />
      {isLoading || !data ? <Loading /> : (
        <>
          <Table head={['User', 'Role', 'Country', 'Plan', 'Expenses', 'Joined', '']}>
            {data.data.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <Td><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></Td>
                <Td>{u.role === 'admin' ? <Badge color="teal">Admin</Badge> : <Badge>User</Badge>}</Td>
                <Td>{u.country ?? '—'}</Td>
                <Td>{u.subscription?.status === 'active' ? <Badge color="amber">Pro · {u.subscription.billing_cycle}</Badge> : <span className="text-slate-500">Free</span>}</Td>
                <Td>{u.expenses_count}</Td>
                <Td className="whitespace-nowrap text-slate-500">{date(u.created_at)}</Td>
                <Td className="whitespace-nowrap text-right">
                  {u.id !== me?.id && <>
                    {u.role === 'admin'
                      ? <Button size="sm" variant="ghost" onClick={() => confirm(`Remove admin access from ${u.name}?`) && setRoleM.mutate({ id: u.id, role: 'user' })}><ShieldOff className="h-4 w-4" /> Remove admin</Button>
                      : <Button size="sm" variant="ghost" onClick={() => confirm(`Make ${u.name} an admin?`) && setRoleM.mutate({ id: u.id, role: 'admin' })}><Shield className="h-4 w-4" /> Make admin</Button>}
                    <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => confirm(`Delete ${u.name} and all their data? This cannot be undone.`) && del.mutate(u.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
                  </>}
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
