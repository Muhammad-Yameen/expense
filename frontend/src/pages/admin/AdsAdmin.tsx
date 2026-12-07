import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Alert, Button, Card, Field, Input, Loading, PageHeader } from '../../components/ui'

interface Ads { is_enabled: boolean; google_ads_client_id: string | null; google_ads_slot_id: string | null; ad_unlock_amount: number }

export default function AdsAdmin() {
  const { data, isLoading } = useApi<Ads>('/admin/ad-settings')
  const [f, setF] = useState<Ads | null>(null)
  useEffect(() => { if (data) setF(data) }, [data])
  const save = useApiMutation((b: Ads) => api.put('/admin/ad-settings', b), { invalidate: ['/admin/ad-settings', '/plan-limits', '/ads'], success: 'Ad settings saved' })
  if (isLoading || !f) return <Loading />
  return (
    <>
      <PageHeader title="Ads" subtitle="Let free users watch an ad to unlock extra records." />
      <Card className="max-w-xl">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(f) }} className="space-y-4">
          <label className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
            <span><p className="font-medium">Ad unlocks</p><p className="text-sm text-slate-500">Show "Watch an ad for more" when a free user hits a limit.</p></span>
            <input type="checkbox" className="h-5 w-5" checked={f.is_enabled} onChange={(e) => setF({ ...f, is_enabled: e.target.checked })} />
          </label>
          <Field label="Records unlocked per ad"><Input type="number" min="1" value={f.ad_unlock_amount} onChange={(e) => setF({ ...f, ad_unlock_amount: Number(e.target.value) })} /></Field>
          <Field label="Google AdSense client ID" hint="ca-pub-..."><Input value={f.google_ads_client_id ?? ''} onChange={(e) => setF({ ...f, google_ads_client_id: e.target.value || null })} /></Field>
          <Field label="Ad slot ID"><Input value={f.google_ads_slot_id ?? ''} onChange={(e) => setF({ ...f, google_ads_slot_id: e.target.value || null })} /></Field>
          <Alert tone="blue">Like the old app, the unlock is granted when the user clicks the button. Showing a real rewarded ad needs an ad network that supports rewarded ads on the web.</Alert>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </form>
      </Card>
    </>
  )
}
