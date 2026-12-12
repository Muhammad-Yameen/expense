import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Alert, Button, Card, Field, Input, Loading, PageHeader } from '../../components/ui'

interface AppLinks {
  ios_link: string | null
  android_link: string | null
}

export default function AppLinksAdmin() {
  const { data, isLoading } = useApi<AppLinks>('/admin/app-link-settings')
  const [f, setF] = useState<AppLinks | null>(null)
  useEffect(() => { if (data) setF(data) }, [data])
  const save = useApiMutation((b: AppLinks) => api.put('/admin/app-link-settings', b), {
    invalidate: ['/admin/app-link-settings', '/public/app-links'],
    success: 'App links saved',
  })
  if (isLoading || !f) return <Loading />

  return (
    <>
      <PageHeader title="App links" subtitle="Where the mobile app sends people to download or update it, per platform." />
      <Card className="max-w-xl">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(f) }} className="space-y-4">
          <Field label="iOS link" hint="App Store page, e.g. https://apps.apple.com/app/id0000000000">
            <Input value={f.ios_link ?? ''} onChange={(e) => setF({ ...f, ios_link: e.target.value || null })} placeholder="https://apps.apple.com/app/id..." />
          </Field>
          <Field label="Android link" hint="Play Store page, e.g. https://play.google.com/store/apps/details?id=com.expensemanager.mobile">
            <Input value={f.android_link ?? ''} onChange={(e) => setF({ ...f, android_link: e.target.value || null })} placeholder="https://play.google.com/store/apps/details?id=..." />
          </Field>
          <Alert tone="blue">The app reads these from <code>/public/app-links</code> and picks the one matching the device's platform — no app update needed when you change them here.</Alert>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </form>
      </Card>
    </>
  )
}
