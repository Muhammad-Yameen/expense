import { useState } from 'react'
import { Star, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { date } from '../../lib/format'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Button, EmptyState, Loading, PageHeader, Pager, Select, cx } from '../../components/ui'
import type { Paginated } from '../../types'

interface Rating {
  id: number
  rating: number
  feedback: string | null
  platform: 'ios' | 'android' | null
  app_version: string | null
  created_at: string
  user: { id: number; name: string; email: string } | null
}

function Stars({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cx('h-4 w-4', i <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />
      ))}
    </div>
  )
}

export default function RatingsAdmin() {
  const [rating, setRating] = useState('')
  const [page, setPage] = useState(1)
  const { data, isLoading } = useApi<Paginated<Rating>>('/admin/ratings', { rating: rating || undefined, page })
  const del = useApiMutation((id: number) => api.delete(`/admin/ratings/${id}`), { invalidate: ['/admin'], success: 'Rating deleted' })

  return (
    <>
      <PageHeader title="App ratings" subtitle="In-app star ratings and feedback submitted from the mobile app." action={
        <Select className="w-full sm:w-36" value={rating} onChange={(e) => { setRating(e.target.value); setPage(1) }}>
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? '' : 's'}</option>)}
        </Select>} />
      {isLoading || !data ? <Loading /> : !data.data.length ? <EmptyState icon={<Star className="h-10 w-10" />} title="No ratings yet" /> : (
        <>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {data.data.map((r) => (
              <div key={r.id} className="flex items-start gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={r.rating} />
                    {r.platform && <span className="text-xs font-medium uppercase text-slate-400">{r.platform}</span>}
                    {r.app_version && <span className="text-xs text-slate-400">v{r.app_version}</span>}
                  </div>
                  {r.feedback && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{r.feedback}</p>}
                  <p className="mt-2 truncate text-xs text-slate-400">{r.user ? `${r.user.name} · ${r.user.email}` : 'Guest'} · {date(r.created_at)}</p>
                </div>
                <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => confirm('Delete this rating?') && del.mutate(r.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
          <Pager page={data.current_page} last={data.last_page} onChange={setPage} />
        </>
      )}
    </>
  )
}
