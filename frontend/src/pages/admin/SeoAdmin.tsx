import { useEffect, useState, type FormEvent } from 'react'
import { api, fieldErrors } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Button, Card, Field, Input, Loading, PageHeader, Textarea, cx } from '../../components/ui'

interface Seo { page_key: string; page_title: string; meta_description: string | null; meta_keywords: string | null; og_title: string | null; og_description: string | null; og_image: string | null }
const PAGES = [['home', 'Home'], ['pricing', 'Pricing'], ['about', 'About'], ['contact', 'Contact']]

export default function SeoAdmin() {
  const { data, isLoading } = useApi<Seo[]>('/admin/seo')
  const [key, setKey] = useState('home')
  if (isLoading) return <Loading />
  const row = data?.find((s) => s.page_key === key)
  return (
    <>
      <PageHeader title="SEO settings" subtitle="Titles and descriptions search engines and social networks show for each website page." />
      <div className="grid gap-6 lg:grid-cols-4">
        <nav className="flex gap-2 lg:flex-col">
          {PAGES.map(([k, l]) => (
            <button key={k} onClick={() => setKey(k)} className={cx('rounded-lg px-4 py-2 text-left text-sm font-medium', key === k ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-100')}>{l}</button>
          ))}
        </nav>
        <div className="lg:col-span-3"><SeoForm key={key} pageKey={key} row={row} /></div>
      </div>
    </>
  )
}

function SeoForm({ pageKey, row }: { pageKey: string; row?: Seo }) {
  const blank = { page_title: '', meta_description: '', meta_keywords: '', og_title: '', og_description: '', og_image: '' }
  const [f, setF] = useState(blank)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => { setF(row ? Object.fromEntries(Object.keys(blank).map((k) => [k, (row as unknown as Record<string, string | null>)[k] ?? ''])) as typeof blank : blank) }, [row]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = useApiMutation((b: object) => api.put(`/admin/seo/${pageKey}`, b), { invalidate: ['/admin/seo'], success: 'SEO saved', onError: (e) => { setErrors(fieldErrors(e)) } })
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v || null]))) }
  return (
    <Card>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Page title" error={errors.page_title} hint={`${f.page_title.length}/60 characters is ideal`}><Input value={f.page_title} onChange={set('page_title')} required /></Field>
        <Field label="Meta description" hint={`${f.meta_description.length}/160 characters is ideal`}><Textarea value={f.meta_description} onChange={set('meta_description')} /></Field>
        <Field label="Keywords" hint="Comma separated"><Input value={f.meta_keywords} onChange={set('meta_keywords')} /></Field>
        <hr className="border-slate-100" />
        <p className="text-sm font-medium text-slate-700">Social sharing (optional)</p>
        <Field label="Share title"><Input value={f.og_title} onChange={set('og_title')} /></Field>
        <Field label="Share description"><Textarea value={f.og_description} onChange={set('og_description')} /></Field>
        <Field label="Share image URL" error={errors.og_image}><Input type="url" value={f.og_image} onChange={set('og_image')} placeholder="https://" /></Field>
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Search preview</p>
          <p className="mt-1 truncate text-lg text-blue-700">{f.page_title || 'Page title'}</p>
          <p className="line-clamp-2 text-sm text-slate-600">{f.meta_description || 'Description shown under the title in search results.'}</p>
        </div>
        <Button type="submit" loading={save.isPending}>Save</Button>
      </form>
    </Card>
  )
}
