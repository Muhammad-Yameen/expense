import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { usePolicy, usePolicies } from '../../lib/hooks'

function formatDate(d: string) {
  const date = new Date(d)
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function PolicyPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const { data: policy, isLoading, isError } = usePolicy(slug)
  const { data: policies } = usePolicies()

  useEffect(() => {
    if (policy?.title) document.title = `${policy.title} — Cash Track`
  }, [policy?.title])

  return (
    <div>
      <div className="border-b border-slate-100 bg-slate-50">
        <div className="mx-auto max-w-3xl px-4 py-14">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Legal</p>
          {isLoading ? (
            <div className="mt-2 h-10 w-2/3 animate-pulse rounded bg-slate-200" />
          ) : (
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900">{policy?.title ?? 'Policy not found'}</h1>
          )}
          {policy && (
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
              <span>Effective date: <span className="font-medium text-slate-700">{formatDate(policy.effectiveDate)}</span></span>
              <span>Last updated: <span className="font-medium text-slate-700">{formatDate(policy.lastUpdated)}</span></span>
              <span className="font-medium text-brand-700">Version {policy.version}</span>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-14">
        {isError && (
          <p className="text-slate-600">We couldn't find that policy. See the full list below.</p>
        )}
        {policy && (
          <div className="policy-content text-[15px] leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: policy.content }} />
        )}

        {!!policies?.length && (
          <div className="mt-14 border-t border-slate-100 pt-8">
            <p className="mb-3 text-sm font-semibold text-slate-900">Other legal documents</p>
            <ul className="space-y-2 text-sm">
              {policies.filter((p) => p.slug !== slug).map((p) => (
                <li key={p.slug}><Link to={`/legal/${p.slug}`} className="text-brand-700 hover:underline">{p.title}</Link></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
