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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Manage the Spacia platform</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, href }) => (
            <Link key={label} href={href} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-sm transition-shadow">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500 mt-0.5">{label}</p>
            </Link>
          ))}
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Verification queue</h2>
            <p className="text-sm text-gray-500 mb-4">No pending verifications</p>
            <Link href="/admin/verifications" className="text-sm text-indigo-600 hover:underline">View queue →</Link>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Recent reports</h2>
            <p className="text-sm text-gray-500 mb-4">No open reports</p>
            <Link href="/admin/reports" className="text-sm text-indigo-600 hover:underline">View reports →</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
