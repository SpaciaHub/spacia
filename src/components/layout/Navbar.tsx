'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, MessageSquare, LayoutDashboard, LogOut, ChevronDown, Bookmark, CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import ThemeToggle from '@/components/theme/ThemeToggle'
import SpaciaLogo from '@/components/brand/SpaciaLogo'

export default function Navbar() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)

  function handleLogout() {
    logout()
    router.push('/')
  }

  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
      <SpaciaLogo size="sm" />

      <div className="hidden md:flex items-center gap-6">
        <Link href="/listings" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
          <Search className="w-4 h-4" />
          Browse
        </Link>
        {user && (
          <>
            <Link href="/messages" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
              <MessageSquare className="w-4 h-4" />
              Messages
            </Link>
            {user.role === 'student' && (
              <Link href="/dashboard/saved" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
                <Bookmark className="w-4 h-4" />
                Saved
              </Link>
            )}
            <Link href="/dashboard/viewings" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
              <CalendarDays className="w-4 h-4" />
              Viewings
            </Link>
            <Link href="/dashboard" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </Link>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle compact />
        {user ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white hover:bg-zinc-700 transition-colors"
            >
              <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-xs font-bold">
                {user.full_name?.[0]?.toUpperCase()}
              </div>
              <span className="hidden sm:block max-w-[120px] truncate">{user.full_name?.split(' ')[0]}</span>
              <span className={`hidden sm:block text-xs font-medium px-1.5 py-0.5 rounded-md ${
                user.role === 'landlord' || user.role === 'agent' ? 'bg-amber-500/20 text-amber-400' :
                user.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                'bg-indigo-500/20 text-indigo-400'
              }`}>
                {user.role === 'agent' ? 'Agent' : user.role === 'landlord' ? 'Landlord' : user.role === 'admin' ? 'Admin' : 'Student'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl z-20 overflow-hidden">
                  <div className="px-4 py-3 border-b border-zinc-800">
                    <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
                    <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Link>
                  {user.role === 'student' && (
                    <Link
                      href="/dashboard/saved"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <Bookmark className="w-4 h-4" />
                      Saved listings
                    </Link>
                  )}
                  {user.role === 'admin' && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      Admin panel
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-800 transition-colors border-t border-zinc-800"
                  >
                    <LogOut className="w-4 h-4" />
                    Log out
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <Link href="/login" className="text-sm text-zinc-400 hover:text-white transition-colors">Log in</Link>
            <Link href="/signup" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-500 transition-colors">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}
