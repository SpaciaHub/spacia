import Link from 'next/link'
import { Home, Search, MessageSquare, User, LayoutDashboard } from 'lucide-react'

export default function Navbar() {
  return (
    <nav className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
      <Link href="/" className="text-xl font-bold text-indigo-600">Spacia</Link>

      <div className="hidden md:flex items-center gap-6">
        <Link href="/listings" className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors">
          <Search className="w-4 h-4" />
          Browse
        </Link>
        <Link href="/messages" className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors">
          <MessageSquare className="w-4 h-4" />
          Messages
        </Link>
        <Link href="/dashboard" className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition-colors">
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <Link href="/auth/login" className="text-sm text-gray-600 hover:text-gray-900">Log in</Link>
        <Link href="/auth/signup" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors">
          Sign up
        </Link>
      </div>
    </nav>
  )
}
