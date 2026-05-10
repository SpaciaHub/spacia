import Link from 'next/link'
import { Plus, Eye, MessageSquare, Clock, AlertCircle } from 'lucide-react'

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-zinc-400 text-sm mt-1">Manage your listings and inquiries</p>
          </div>
          <Link
            href="/dashboard/listings/new"
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New listing
          </Link>
        </div>

        {/* Verification banner */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 mb-6 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-amber-300">Your account is not yet verified</p>
            <p className="text-xs text-amber-400/70 mt-0.5">Complete verification to list properties and gain the verified badge.</p>
          </div>
          <Link href="/dashboard/verify" className="bg-amber-500 text-zinc-900 px-4 py-2 rounded-lg text-xs font-medium hover:bg-amber-400 transition-colors shrink-0">
            Get verified
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total listings', value: '0', icon: Eye },
            { label: 'Total inquiries', value: '0', icon: MessageSquare },
            { label: 'Viewings booked', value: '0', icon: Clock },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-indigo-400" />
              </div>
              <p className="text-2xl font-bold text-white">{value}</p>
              <p className="text-sm text-zinc-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Listings */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl">
          <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="font-semibold text-white">Your listings</h2>
            <Link href="/dashboard/listings" className="text-sm text-indigo-400 hover:text-indigo-300">View all</Link>
          </div>
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Plus className="w-8 h-8 text-zinc-600" />
            </div>
            <p className="text-zinc-500 text-sm mb-4">No listings yet. Create your first listing to get started.</p>
            <Link
              href="/dashboard/listings/new"
              className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create listing
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
