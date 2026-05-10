import Link from 'next/link'
import { Users, Home, Flag, DollarSign, Clock } from 'lucide-react'

const stats = [
  { label: 'Total users', value: '0', icon: Users, href: '/admin/users' },
  { label: 'Active listings', value: '0', icon: Home, href: '/admin/listings' },
  { label: 'Pending verifications', value: '0', icon: Clock, href: '/admin/verifications' },
  { label: 'Open reports', value: '0', icon: Flag, href: '/admin/reports' },
  { label: 'Revenue (month)', value: '₦0', icon: DollarSign, href: '/admin/revenue' },
]

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-zinc-400 text-sm mt-1">Manage the Spacia platform</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, href }) => (
            <Link key={label} href={href} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 hover:border-zinc-700 transition-colors">
              <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-indigo-400" />
              </div>
              <p className="text-2xl font-bold text-white">{value}</p>
              <p className="text-sm text-zinc-400 mt-0.5">{label}</p>
            </Link>
          ))}
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-3">Verification queue</h2>
            <p className="text-sm text-zinc-500 mb-4">No pending verifications</p>
            <Link href="/admin/verifications" className="text-sm text-indigo-400 hover:text-indigo-300">View queue →</Link>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <h2 className="font-semibold text-white mb-3">Recent reports</h2>
            <p className="text-sm text-zinc-500 mb-4">No open reports</p>
            <Link href="/admin/reports" className="text-sm text-indigo-400 hover:text-indigo-300">View reports →</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
