import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { formatDuration } from '../../lib/format'
import { Alert, Button, Card, Field, Input, Loading, PageHeader } from '../../components/ui'

interface Ads {
  is_enabled: boolean
  google_ads_client_id: string | null
  google_ads_slot_id: string | null
  ad_unlock_amount: number
  ad_free_access_minutes: number
  admob_rewarded_ad_unit_id_ios: string | null
  admob_rewarded_ad_unit_id_android: string | null
  admob_banner_ad_unit_id_ios: string | null
  admob_banner_ad_unit_id_android: string | null
  admob_native_ad_unit_id_ios: string | null
  admob_native_ad_unit_id_android: string | null
}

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

          <div className="space-y-4 rounded-lg border border-slate-200 p-4">
            <p className="font-medium">Mobile app — watch 2 ads for free access</p>
            <Field label="Free access granted (minutes)" hint={`How long a user gets premium-like access for watching 2 rewarded videos — currently ${formatDuration(f.ad_free_access_minutes)}. Watching another 2 before it expires stacks on top instead of replacing it.`}>
              <Input type="number" min="1" max="10080" value={f.ad_free_access_minutes} onChange={(e) => setF({ ...f, ad_free_access_minutes: Number(e.target.value) })} />
            </Field>
          </div>

          <div className="space-y-4 rounded-lg border border-slate-200 p-4">
            <p className="font-medium">Mobile app — rewarded video (AdMob)</p>
            <Field label="Rewarded ad unit ID — iOS" hint="From your AdMob dashboard. Leave blank to use Google's test ad unit (shows a real test video, grants no real revenue).">
              <Input value={f.admob_rewarded_ad_unit_id_ios ?? ''} onChange={(e) => setF({ ...f, admob_rewarded_ad_unit_id_ios: e.target.value || null })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" />
            </Field>
            <Field label="Rewarded ad unit ID — Android" hint="From your AdMob dashboard. Leave blank to use Google's test ad unit.">
              <Input value={f.admob_rewarded_ad_unit_id_android ?? ''} onChange={(e) => setF({ ...f, admob_rewarded_ad_unit_id_android: e.target.value || null })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" />
            </Field>
            <Alert tone="amber">
              The AdMob <strong>App ID</strong> (one per platform, different from the ad unit ID above) is baked into the app at build time — it lives in the mobile repo's app.json, not here. Changing it needs a new app build; these ad unit IDs take effect immediately.
            </Alert>
          </div>

          <div className="space-y-4 rounded-lg border border-slate-200 p-4">
            <p className="font-medium">Mobile app — banner ad (AdMob)</p>
            <Field label="Banner ad unit ID — iOS" hint="Shown on the free plan's Profile screen. Leave blank to use Google's test ad unit.">
              <Input value={f.admob_banner_ad_unit_id_ios ?? ''} onChange={(e) => setF({ ...f, admob_banner_ad_unit_id_ios: e.target.value || null })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" />
            </Field>
            <Field label="Banner ad unit ID — Android" hint="Leave blank to use Google's test ad unit.">
              <Input value={f.admob_banner_ad_unit_id_android ?? ''} onChange={(e) => setF({ ...f, admob_banner_ad_unit_id_android: e.target.value || null })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" />
            </Field>
          </div>

          <div className="space-y-4 rounded-lg border border-slate-200 p-4">
            <p className="font-medium">Mobile app — native advanced ad (AdMob)</p>
            <Field label="Native ad unit ID — iOS" hint="Shown on the dashboard, styled to match the app. Leave blank to use Google's test ad unit.">
              <Input value={f.admob_native_ad_unit_id_ios ?? ''} onChange={(e) => setF({ ...f, admob_native_ad_unit_id_ios: e.target.value || null })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" />
            </Field>
            <Field label="Native ad unit ID — Android" hint="Leave blank to use Google's test ad unit.">
              <Input value={f.admob_native_ad_unit_id_android ?? ''} onChange={(e) => setF({ ...f, admob_native_ad_unit_id_android: e.target.value || null })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" />
            </Field>
          </div>

          <Field label="Google AdSense client ID" hint="ca-pub-... — for a web display ad, not used by the mobile app."><Input value={f.google_ads_client_id ?? ''} onChange={(e) => setF({ ...f, google_ads_client_id: e.target.value || null })} /></Field>
          <Field label="Ad slot ID"><Input value={f.google_ads_slot_id ?? ''} onChange={(e) => setF({ ...f, google_ads_slot_id: e.target.value || null })} /></Field>
          <Alert tone="blue">Like the old app, the web unlock is granted when the user clicks the button — showing a real rewarded ad there needs an ad network that supports rewarded ads on the web. The mobile app above now shows a real AdMob rewarded video instead.</Alert>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </form>
      </Card>
    </>
  )
}
