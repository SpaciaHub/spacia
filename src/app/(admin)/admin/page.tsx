'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Users, Home, Flag, Clock, Shield, ArrowRight, Gauge } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { API_BASE_URL } from '@/lib/api'

interface Stats {
  users: number
  listings: number
  pending_verifications: number
  open_reports: number
}

function AdminContent() {
  const [stats, setStats] = useState<Stats>({ users: 0, listings: 0, pending_verifications: 0, open_reports: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${API_BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const statCards = [
    { label: 'Total users', value: stats.users, icon: Users, href: '/admin/users', color: 'indigo' },
    { label: 'Active listings', value: stats.listings, icon: Home, href: '/admin/listings', color: 'indigo' },
    { label: 'Pending verifications', value: stats.pending_verifications, icon: Clock, href: '/admin/verifications', color: stats.pending_verifications > 0 ? 'amber' : 'indigo' },
    { label: 'Open reports', value: stats.open_reports, icon: Flag, href: '/admin/reports', color: stats.open_reports > 0 ? 'red' : 'indigo' },
  ]

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-zinc-400 text-sm mt-1">Manage the Spacia platform</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map(({ label, value, icon: Icon, href, color }) => (
            <Link key={label} href={href} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 hover:border-zinc-600 transition-colors group">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${
                color === 'amber' ? 'bg-amber-500/20' : color === 'red' ? 'bg-red-500/20' : 'bg-indigo-600/20'
              }`}>
                <Icon className={`w-5 h-5 ${
                  color === 'amber' ? 'text-amber-400' : color === 'red' ? 'text-red-400' : 'text-indigo-400'
                }`} />
              </div>
              {loading ? (
                <div className="h-8 w-10 bg-zinc-800 rounded animate-pulse mb-1" />
              ) : (
                <p className={`text-2xl font-bold ${
                  color === 'amber' ? 'text-amber-300' : color === 'red' ? 'text-red-300' : 'text-white'
                }`}>{value}</p>
              )}
              <p className="text-sm text-zinc-400 mt-0.5">{label}</p>
            </Link>
          ))}
        </div>

        {/* Action cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link href="/admin/launch" className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-6 hover:border-indigo-400 transition-colors group">
            <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center mb-3">
              <Gauge className="w-5 h-5 text-indigo-300" />
            </div>
            <h2 className="font-semibold text-white mb-1">Launch readiness</h2>
            <p className="text-sm text-zinc-400 mb-4">Check supply, trust, media, payments, reports, and stale listing risk before launch</p>
            <span className="flex items-center gap-1 text-sm text-indigo-300 font-medium group-hover:gap-2 transition-all">
              Open command center <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Verification queue — highlighted if there are pending */}
          <Link
            href="/admin/verifications"
            className={`rounded-2xl p-6 border transition-colors group ${
              stats.pending_verifications > 0
                ? 'bg-amber-500/10 border-amber-500/30 hover:border-amber-400'
                : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-amber-500/20 rounded-xl flex items-center justify-center">
                <Shield className="w-5 h-5 text-amber-400" />
              </div>
              {stats.pending_verifications > 0 && (
                <span className="text-xs font-bold bg-amber-500 text-zinc-900 px-2 py-0.5 rounded-full">
                  {stats.pending_verifications} new
                </span>
              )}
            </div>
            <h2 className="font-semibold text-white mb-1">Verification queue</h2>
            <p className="text-sm text-zinc-500 mb-4">
              {stats.pending_verifications > 0
                ? `${stats.pending_verifications} landlord${stats.pending_verifications > 1 ? 's' : ''} waiting for approval`
                : 'No pending verifications'}
            </p>
            <span className="flex items-center gap-1 text-sm text-amber-400 font-medium group-hover:gap-2 transition-all">
              Review applications <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Reports */}
          <Link
            href="/admin/reports"
            className={`rounded-2xl p-6 border transition-colors group ${
              stats.open_reports > 0
                ? 'bg-red-500/10 border-red-500/30 hover:border-red-400'
                : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                <Flag className="w-5 h-5 text-red-400" />
              </div>
              {stats.open_reports > 0 && (
                <span className="text-xs font-bold bg-red-500 text-white px-2 py-0.5 rounded-full">
                  {stats.open_reports} open
                </span>
              )}
            </div>
            <h2 className="font-semibold text-white mb-1">Recent reports</h2>
            <p className="text-sm text-zinc-500 mb-4">
              {stats.open_reports > 0
                ? `${stats.open_reports} report${stats.open_reports > 1 ? 's' : ''} need attention`
                : 'No open reports'}
            </p>
            <span className="flex items-center gap-1 text-sm text-red-400 font-medium group-hover:gap-2 transition-all">
              View reports <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Users */}
          <Link href="/admin/users" className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-600 transition-colors group">
            <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-3">
              <Users className="w-5 h-5 text-indigo-400" />
            </div>
            <h2 className="font-semibold text-white mb-1">User management</h2>
            <p className="text-sm text-zinc-500 mb-4">View, suspend, or manage all platform users</p>
            <span className="flex items-center gap-1 text-sm text-indigo-400 font-medium group-hover:gap-2 transition-all">
              Manage users <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Listings */}
          <Link href="/admin/listings" className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-600 transition-colors group">
            <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-3">
              <Home className="w-5 h-5 text-indigo-400" />
            </div>
            <h2 className="font-semibold text-white mb-1">Listings</h2>
            <p className="text-sm text-zinc-500 mb-4">Review, flag, or remove property listings</p>
            <span className="flex items-center gap-1 text-sm text-indigo-400 font-medium group-hover:gap-2 transition-all">
              View listings <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function AdminPage() {
  return (
    <RequireAuth role="admin">
      <AdminContent />
    </RequireAuth>
  )
}
