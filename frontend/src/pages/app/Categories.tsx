import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { api, fieldErrors } from '../../lib/api'
import { useApiMutation, useCategories } from '../../lib/hooks'
import { LimitBanner } from '../../components/finance'
import { Button, EmptyState, Field, Input, Loading, Modal, PageHeader } from '../../components/ui'
import type { Category } from '../../types'

const ICONS = ['🍔', '🚗', '💡', '🎬', '❤️', '🛍️', '📚', '📦', '🏠', '✈️', '📱', '🎁', '👕', '🐾', '💊', '☕', '🏋️', '👶', '💼', '🧾']
const COLORS = ['#f97316', '#3b82f6', '#eab308', '#a855f7', '#ef4444', '#ec4899', '#06b6d4', '#6b7280', '#22c55e', '#0d9488', '#8b5cf6', '#f43f5e']

export default function Categories() {
  const { data, isLoading } = useCategories()
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const del = useApiMutation((id: number) => api.delete(`/categories/${id}`), { invalidate: ['/categories', '/plan-limits'], success: 'Category deleted' })

  return (
    <>
      <PageHeader title="Categories" subtitle="Group your expenses the way that makes sense to you." action={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add category</Button>} />
      <LimitBanner module="categories" label="categories" />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState icon={<Tags className="h-10 w-10" />} title="No categories" action={<Button onClick={() => setEditing('new')}>Add category</Button>} /> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg text-xl" style={{ background: `${c.color}22` }}>{c.icon}</span>
              <span className="flex-1 font-medium">{c.name}</span>
              <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="sm" className="text-rose-600" onClick={() => confirm(`Delete "${c.name}"? Existing expenses keep the name.`) && del.mutate(c.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
      {editing && <CategoryForm category={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function CategoryForm({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const [form, setForm] = useState({ name: category?.name ?? '', icon: category?.icon ?? '📦', color: category?.color ?? '#0d9488' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useApiMutation((body: object) => (category ? api.patch(`/categories/${category.id}`, body) : api.post('/categories', body)),
    { invalidate: ['/categories', '/expenses', '/plan-limits'], success: 'Category saved', onSuccess: onClose, onError: (e) => { setErrors(fieldErrors(e)) } })
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(form) }
  return (
    <Modal open onClose={onClose} title={category ? 'Edit category' : 'Add category'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus /></Field>
        <Field label="Icon">
          <div className="flex flex-wrap gap-1.5">
            {ICONS.map((i) => <button type="button" key={i} onClick={() => setForm({ ...form, icon: i })} className={`h-9 w-9 rounded-lg text-lg ${form.icon === i ? 'bg-brand-100 ring-2 ring-brand-600' : 'bg-slate-50 hover:bg-slate-100'}`}>{i}</button>)}
          </div>
        </Field>
        <Field label="Colour">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => <button type="button" key={c} onClick={() => setForm({ ...form, color: c })} className={`h-7 w-7 rounded-full ${form.color === c ? 'ring-2 ring-slate-900 ring-offset-2' : ''}`} style={{ background: c }} aria-label={c} />)}
          </div>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}
