'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, Users, Shield, ShieldOff, Search } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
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

const ROLE_COLORS: Record<string, string> = {
  student: 'bg-blue-500/20 text-blue-400',
  landlord: 'bg-indigo-500/20 text-indigo-400',
  agent: 'bg-purple-500/20 text-purple-400',
  admin: 'bg-amber-500/20 text-amber-400',
}

const VERIFICATION_COLORS: Record<string, string> = {
  verified: 'text-green-400',
  pending: 'text-amber-400',
  unverified: 'text-zinc-500',
  suspended: 'text-red-400',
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
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <Link href="/admin" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Admin dashboard
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Users</h1>
            <p className="text-zinc-400 text-sm mt-0.5">{total} total</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6">
          <div className="flex-1 flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5">
            <Search className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="text"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent outline-none text-sm text-white placeholder-zinc-500"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-300 outline-none"
          >
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="landlord">Landlords</option>
            <option value="agent">Agents</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-14 bg-zinc-800 rounded-xl animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-zinc-500 text-sm">No users found</div>
          ) : (
            <div className="divide-y divide-zinc-800">
              {filtered.map((user) => (
                <div key={user._id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className={`font-medium text-sm ${user.is_active ? 'text-white' : 'text-zinc-500 line-through'}`}>
                        {user.full_name}
                      </p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[user.role] ?? 'bg-zinc-700 text-zinc-400'}`}>
                        {user.role}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {user.role !== 'student' && (
                      <span className={`text-xs font-medium ${VERIFICATION_COLORS[user.verification_status] ?? 'text-zinc-500'}`}>
                        {user.verification_status}
                      </span>
                    )}
                    <span className="text-xs text-zinc-600">
                      {new Date(user.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <button
                      onClick={() => toggleStatus(user._id)}
                      disabled={toggling === user._id}
                      title={user.is_active ? 'Suspend user' : 'Reactivate user'}
                      className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${
                        user.is_active
                          ? 'text-zinc-400 hover:bg-red-500/10 hover:text-red-400'
                          : 'text-green-400 hover:bg-green-500/10'
                      }`}
                    >
                      {user.is_active ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AdminUsersPage() {
  return (
    <RequireAuth role="admin">
      <UsersContent />
    </RequireAuth>
  )
}
