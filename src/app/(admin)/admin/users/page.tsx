'use client'

import { useCallback, useEffect, useState } from 'react'
import RequireAuth from '@/components/auth/RequireAuth'
import AdminFrame, { AdminChips, AdminListHead, AdminSearch, AdminSkeleton } from '@/components/admin/AdminFrame'
import { API_BASE_URL } from '@/lib/api'

interface User {
  _id: string
  full_name: string
  email: string
  phone?: string
  role: string
  verification_status: string
  is_active: boolean
  createdAt: string
}

async function adminRequest(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message)
  return data
}

const ROLES = [
  { value: '', label: 'All' },
  { value: 'student', label: 'Students' },
  { value: 'landlord', label: 'Landlords' },
  { value: 'agent', label: 'Agents' },
  { value: 'admin', label: 'Admins' },
]

const VERIFICATION_TONE: Record<string, string> = {
  verified: 'ok',
  pending: 'wait',
  unverified: '',
  suspended: 'bad',
}

function UsersContent() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [toggling, setToggling] = useState<string | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (roleFilter) qs.set('role', roleFilter)
      const data = await adminRequest(`/admin/users?${qs}`)
      setUsers(data.users)
      setTotal(data.total)
    } catch {} finally { setLoading(false) }
  }, [roleFilter])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  async function toggleStatus(id: string) {
    setToggling(id)
    try {
      const { is_active } = await adminRequest(`/admin/users/${id}/toggle`, { method: 'PATCH' })
      setUsers((prev) => prev.map((u) => u._id === id ? { ...u, is_active } : u))
    } catch {} finally { setToggling(null) }
  }

  const filtered = search
    ? users.filter((u) =>
        u.full_name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
      )
    : users

  return (
    <AdminFrame
      title="Users"
      description={<><b>{total.toLocaleString('en-NG')}</b> account{total === 1 ? '' : 's'}{roleFilter ? ` · ${ROLES.find((r) => r.value === roleFilter)?.label.toLowerCase()}` : ''}. Suspend an account to block sign in; reactivate to restore it.</>}
    >
      <div className="ad-tools">
        <AdminSearch value={search} onChange={setSearch} placeholder="Search by name or email" />
        <AdminChips label="Filter by role" value={roleFilter} onChange={setRoleFilter} options={ROLES} />
      </div>

      <AdminListHead label={loading ? 'Loading' : `${filtered.length} shown`} right={<span className="ad-hide-m">Joined</span>} />
      {loading ? (
        <AdminSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <p className="db-empty">No users found.</p>
      ) : (
        filtered.map((user) => (
          <div key={user._id} className="ad-row">
            <span className="db-av" aria-hidden="true" style={user.is_active ? undefined : { opacity: 0.5 }}>
              {user.full_name.trim().charAt(0).toUpperCase()}
            </span>
            <div className="ad-row-main">
              <div className="ad-row-t">
                <b className={user.is_active ? undefined : 'off'}>{user.full_name}</b>
                <span className="ad-tags">
                  <span className={`db-tag ${user.role === 'admin' ? 'sig' : ''}`}>{user.role}</span>
                  {user.role !== 'student' && user.role !== 'admin' && (
                    <span className={`db-tag ${VERIFICATION_TONE[user.verification_status] ?? ''}`}>{user.verification_status}</span>
                  )}
                  {!user.is_active && user.verification_status !== 'suspended' && <span className="db-tag bad">Suspended</span>}
                </span>
              </div>
              <span className="ad-row-s">{user.email}{user.phone ? ` · ${user.phone}` : ''}</span>
            </div>
            <div className="ad-row-side keep">
              <span className="ad-meta ad-hide-m">
                {new Date(user.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={() => toggleStatus(user._id)}
                disabled={toggling === user._id}
                className={`ad-toggle ${user.is_active ? '' : 'on'}`}
                aria-label={`${user.is_active ? 'Suspend' : 'Reactivate'} ${user.full_name}`}
              >
                {toggling === user._id ? '…' : user.is_active ? 'Suspend' : 'Reactivate'}
              </button>
            </div>
          </div>
        ))
      )}
    </AdminFrame>
  )
}

export default function AdminUsersPage() {
  return (
    <RequireAuth role="admin">
      <UsersContent />
    </RequireAuth>
  )
}
