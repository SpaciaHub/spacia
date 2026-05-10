import Link from 'next/link'
import { Search, MessageSquare, LayoutDashboard } from 'lucide-react'

export default function Navbar() {
  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
      <Link href="/" className="text-xl font-bold text-indigo-400">Spacia</Link>

      <div className="hidden md:flex items-center gap-6">
        <Link href="/listings" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
          <Search className="w-4 h-4" />
          Browse
        </Link>
        <Link href="/messages" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
          <MessageSquare className="w-4 h-4" />
          Messages
        </Link>
        <Link href="/dashboard" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <Link href="/login" className="text-sm text-zinc-400 hover:text-white transition-colors">Log in</Link>
        <Link href="/signup" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-500 transition-colors">
          Sign up
        </Link>
      </div>
    </nav>
  )
}
