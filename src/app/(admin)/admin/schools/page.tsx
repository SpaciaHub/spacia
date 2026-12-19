'use client'

import { FormEvent, useState } from 'react'
import useSWR from 'swr'
import { useAuth } from '@/context/AuthContext'
import AdminFrame, { AdminListHead } from '@/components/admin/AdminFrame'
import RequireAuth from '@/components/auth/RequireAuth'
import { request } from '@/lib/api'
import { useDirectory } from '@/lib/directory'

interface Queue {
  pending: { _id: string; name: string; city: string }[]
  demand: { _id: string; count: number }[]
}

function Review() {
  const { user } = useAuth()
  const { schools, mutate: refresh } = useDirectory()
  const { data, error, mutate } = useSWR(['school-review', user?.id], () => request<Queue>('/schools/review'))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function decide(id: string, status: string, form?: FormEvent<HTMLFormElement>) {
    form?.preventDefault()
    const fields = form ? Object.fromEntries(new FormData(form.currentTarget)) : {}
    setBusy(true)
    setMessage('')
    try {
      await request('/schools/review/' + id, { method: 'PATCH', body: JSON.stringify({ ...fields, status }) })
      await Promise.all([mutate(), refresh()])
      setMessage(status === 'approved' ? 'School published.' : 'Request dismissed.')
    } catch (e) { setMessage((e as Error).message) }
    finally { setBusy(false) }
  }
  const field = 'w-full min-w-0 rounded-md border border-line bg-paper p-3 text-ink'
  return (
    <AdminFrame title="Schools" description={schools.length + ' schools in the directory'}>
      <AdminListHead label="Student interest" />
      {error ? <button onClick={() => mutate()}>Retry loading requests</button> : !data ? <p>Loading...</p> : (
        <>
          {!data.demand.length && <p className="db-empty">No registered interest yet.</p>}
          {data.demand.map(({ _id, count }) => (
            <div key={_id} className="flex justify-between gap-4 border-b border-line py-4">
              <span>{_id} · {schools.find(s => s.code === _id)?.name}</span>
              <strong className="shrink-0">{count} {count === 1 ? 'student' : 'students'}</strong>
            </div>
          ))}
          <div className="mt-10"><AdminListHead label={'School requests · ' + data.pending.length} /></div>
          <p role="status" className="my-3">{message}</p>
          {!data.pending.length && <p className="db-empty">No pending requests.</p>}
          {data.pending.map(row => (
            <form key={row._id} className="grid gap-3 border-b border-line py-5 sm:grid-cols-2"
              onSubmit={e => decide(row._id, 'approved', e)}>
              <label>School name<input className={field} name="name" required defaultValue={row.name} maxLength={130} /></label>
              <label>Town or state<input className={field} name="city" required defaultValue={row.city} maxLength={80} /></label>
              <label>School code<input className={field} name="code" placeholder="Unique abbreviation" required maxLength={18} pattern="[A-Za-z][A-Za-z0-9\-]{1,17}" /></label>
              <label>Type<select name="kind" className={field}>
                {['University', 'Polytechnic', 'College', 'Other'].map(kind => <option key={kind}>{kind}</option>)}
              </select></label>
              <div className="flex items-center gap-5">
                <button className="db-btn" disabled={busy}>Approve school</button>
                <button type="button" disabled={busy} onClick={() => decide(row._id, 'dismissed')}>Dismiss</button>
              </div>
            </form>
          ))}
        </>
      )}
    </AdminFrame>
  )
}

export default function SchoolAdmin() {
  return <RequireAuth role="admin"><Review /></RequireAuth>
}
