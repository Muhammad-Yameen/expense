import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { useApi, useApiMutation } from '../../lib/hooks'
import { Alert, Button, Card, Field, Input, Loading, PageHeader } from '../../components/ui'

interface OcrSettings { api_key: string | null }

export default function ScanAdmin() {
  const { data, isLoading } = useApi<OcrSettings>('/admin/ocr-settings')
  const [apiKey, setApiKey] = useState('')
  useEffect(() => { if (data) setApiKey(data.api_key ?? '') }, [data])
  const save = useApiMutation((b: { api_key: string | null }) => api.put('/admin/ocr-settings', b), {
    invalidate: ['/admin/ocr-settings', '/receipts/scan-config'],
    success: 'Scan settings saved',
  })
  if (isLoading) return <Loading />

  const enabled = apiKey.trim().length > 0

  return (
    <>
      <PageHeader title="Receipt scan (OCR)" subtitle="Lets the mobile app read the amount, date and vendor off a photographed receipt." />
      <Card className="max-w-xl">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate({ api_key: apiKey.trim() || null }) }} className="space-y-4">
          <Field label="OCR.space API key" hint="Free tier at ocr.space/ocrapi — no card needed. Leave blank to hide receipt scanning in the app.">
            <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="e.g. K8...xyz" />
          </Field>
          <Alert tone={enabled ? 'green' : 'amber'}>
            {enabled ? 'Receipt scanning is visible in the mobile app.' : 'No key set — receipt scanning is hidden in the mobile app.'}
          </Alert>
          <Button type="submit" loading={save.isPending}>Save</Button>
        </form>
      </Card>
    </>
  )
}
