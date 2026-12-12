import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Alert, Button, Card, Field, Input, Loading, PageHeader } from '../../components/ui'

interface GoogleAuthSettings {
  is_enabled: boolean
  web_client_id: string | null
  ios_client_id: string | null
  android_client_id: string | null
}

export default function GoogleAuthAdmin() {
  const { data, isLoading } = useApi<GoogleAuthSettings>('/admin/google-auth-settings')
  const [f, setF] = useState<GoogleAuthSettings | null>(null)
  useEffect(() => { if (data) setF(data) }, [data])
  const save = useApiMutation((b: GoogleAuthSettings) => api.put('/admin/google-auth-settings', b), {
    invalidate: ['/admin/google-auth-settings', '/public/google-auth-config'],
    success: 'Google login settings saved',
  })
  if (isLoading || !f) return <Loading />

  const canEnable = f.ios_client_id || f.android_client_id || f.web_client_id

  return (
    <>
      <PageHeader title="Google login" subtitle="Let people sign in to the mobile app with their Google account." />
      <Card className="max-w-xl">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(f) }} className="space-y-4">
          <label className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
            <span>
              <p className="font-medium">Show "Continue with Google"</p>
              <p className="text-sm text-slate-500">Toggles the button on the mobile app's login screen — no app update needed.</p>
            </span>
            <input type="checkbox" className="h-5 w-5" checked={f.is_enabled} onChange={(e) => setF({ ...f, is_enabled: e.target.checked })} />
          </label>
          <Field label="iOS client ID" hint='OAuth client of type "iOS" in Google Cloud Console, with Bundle ID com.expensemanager.mobile.'>
            <Input value={f.ios_client_id ?? ''} onChange={(e) => setF({ ...f, ios_client_id: e.target.value || null })} placeholder="xxxx.apps.googleusercontent.com" />
          </Field>
          <Field label="Android client ID" hint='OAuth client of type "Android" in Google Cloud Console, with Package name com.expensemanager.mobile.'>
            <Input value={f.android_client_id ?? ''} onChange={(e) => setF({ ...f, android_client_id: e.target.value || null })} placeholder="xxxx.apps.googleusercontent.com" />
          </Field>
          <Field label="Web client ID" hint="Optional fallback, and required for the audience check if you ever add Google login to the web app too. OAuth client of type Web.">
            <Input value={f.web_client_id ?? ''} onChange={(e) => setF({ ...f, web_client_id: e.target.value || null })} placeholder="xxxx.apps.googleusercontent.com" />
          </Field>
          {f.is_enabled && !canEnable && (
            <Alert tone="amber">Add at least one client ID above — without one the button won't be able to start Google sign-in.</Alert>
          )}
          <Alert tone="blue">
            These client IDs are not secret (they're bundled into the app either way) — create them under "APIs &amp; Services → Credentials" in Google Cloud Console.
            For the iOS and Android clients, Google derives the redirect automatically from the Bundle ID / Package name you enter there — no redirect URI to configure by hand.
          </Alert>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </form>
      </Card>
    </>
  )
}
