import { useState } from 'react'
import { Mail, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { date } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Badge, Button, EmptyState, Loading, PageHeader, Pager, Select, cx } from '../../components/ui'
import type { Paginated } from '../../types'

interface Msg { id: number; name: string; email: string; subject: string; message: string; status: 'new' | 'read' | 'replied'; created_at: string }
const colors = { new: 'blue', read: 'gray', replied: 'green' } as const

export default function ContactsAdmin() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<number | null>(null)
  const { data, isLoading } = useApi<Paginated<Msg>>('/admin/contacts', { status: status || undefined, page })
  const update = useApiMutation((v: { id: number; status: string }) => api.patch(`/admin/contacts/${v.id}`, { status: v.status }), { invalidate: ['/admin'] })
  const del = useApiMutation((id: number) => api.delete(`/admin/contacts/${id}`), { invalidate: ['/admin'], success: 'Message deleted' })

  const toggle = (m: Msg) => {
    setOpen(open === m.id ? null : m.id)
    if (m.status === 'new') update.mutate({ id: m.id, status: 'read' })
  }

  return (
    <>
      <PageHeader title="Contact messages" subtitle="Messages sent from the website's contact form." action={
        <Select className="w-full sm:w-36" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}><option value="">All</option><option value="new">New</option><option value="read">Read</option><option value="replied">Replied</option></Select>} />
      {isLoading || !data ? <Loading /> : !data.data.length ? <EmptyState icon={<Mail className="h-10 w-10" />} title="No messages" /> : (
        <>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {data.data.map((m) => (
              <div key={m.id}>
                <button onClick={() => toggle(m)} className={cx('flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-slate-50', m.status === 'new' && 'bg-sky-50/40')}>
                  <div className="min-w-0 flex-1">
                    <p className={cx('truncate', m.status === 'new' ? 'font-semibold' : 'font-medium')}>{m.subject}</p>
                    <p className="truncate text-sm text-slate-500">{m.name} · {m.email}</p>
                  </div>
                  <Badge color={colors[m.status]}>{m.status}</Badge>
                  <span className="hidden whitespace-nowrap text-xs text-slate-400 sm:block">{date(m.created_at)}</span>
                </button>
                {open === m.id && (
                  <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
                    <p className="whitespace-pre-wrap text-sm text-slate-700">{m.message}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} onClick={() => update.mutate({ id: m.id, status: 'replied' })}
                        className="inline-flex items-center gap-2 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-medium text-white"><Mail className="h-3.5 w-3.5" /> Reply by email</a>
                      {m.status !== 'replied' && <Button size="sm" variant="secondary" onClick={() => update.mutate({ id: m.id, status: 'replied' })}>Mark replied</Button>}
                      <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => confirm('Delete this message?') && del.mutate(m.id)}><Trash2 className="h-4 w-4" /> Delete</Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          <Pager page={data.current_page} last={data.last_page} onChange={setPage} />
        </>
      )}
    </>
  )
}
