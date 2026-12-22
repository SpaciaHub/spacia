import { RpNotice } from '@/components/roofline/RooflinePage'
import { ApiError } from '@/lib/api'

interface Props {
  subject: string
  error: unknown
  busy: boolean
  retry: () => Promise<unknown>
}

export default function RefreshNotice({ subject, error, busy, retry }: Props) {
  if (!error) return null
  const status = error instanceof ApiError ? error.status : undefined
  if (status === 401) return <RpNotice tone="bad">Please log in again.</RpNotice>
  if (status === 403) return <RpNotice tone="bad">This account cannot access {subject}.</RpNotice>

  const message = status === 0 ? 'Could not reach Spacia.'
    : status === 429 ? 'Too many requests. Try again shortly.'
    : `Could not refresh ${subject}.`

  return (
    <RpNotice tone="bad">
      <span>{message}</span>
      <button type="button" className="shrink-0 underline" disabled={busy} onClick={() => void retry()}>
        {busy ? 'Retrying...' : 'Retry'}
      </button>
    </RpNotice>
  )
}
