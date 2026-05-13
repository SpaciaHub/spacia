'use client'

import Link from 'next/link'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import ThemeToggle from '@/components/theme/ThemeToggle'
import SpaciaLogo from '@/components/brand/SpaciaLogo'

export default function LandingNav() {
  const { user, loading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav className="w-full lg:h-[66px] h-[64px] fixed left-0 top-0 z-50 bg-zinc-950/90 font-main text-zinc-300 text-base border-b border-zinc-800 backdrop-blur">
      <div className="flex justify-between items-center h-full px-8 lg:px-[60px]">

        {/* Left links — desktop */}
        <ul className="hidden lg:flex items-center gap-12">
          <li>
            <Link href="/listings" className="hover:text-indigo-300 transition-colors cursor-pointer">Find rooms</Link>
          </li>
          <li>
            <Link href="/signup?role=landlord" className="hover:text-indigo-300 transition-colors cursor-pointer">List property</Link>
          </li>
        </ul>

        {/* Logo — center */}
        <SpaciaLogo size="md" animate />

        {/* Right links — desktop */}
        <ul className="hidden lg:flex items-center gap-4">
          <li>
            <ThemeToggle compact />
          </li>
          {!loading && (
            user ? (
              <>
                <li>
                  <Link href="/dashboard" className="hover:text-indigo-300 transition-colors">Dashboard</Link>
                </li>
                <li>
                  <Link href="/listings" className="bg-indigo-600 hover:bg-indigo-500 transition-colors text-white px-6 py-2.5 rounded-xl font-semibold">
                    Find rooms
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link href="/login" className="hover:text-indigo-300 transition-colors">Log in</Link>
                </li>
                <li>
                  <Link href="/signup" className="bg-indigo-600 hover:bg-indigo-500 transition-colors text-white px-6 py-2.5 rounded-xl font-semibold">
                    Get started
                  </Link>
                </li>
              </>
            )
          )}
        </ul>

        {/* Hamburger — mobile */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle compact />
          <button onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                <path fillRule="evenodd" d="M3 6.75A.75.75 0 013.75 6h16.5a.75.75 0 010 1.5H3.75A.75.75 0 013 6.75zM3 12a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75A.75.75 0 013 12zm0 5.25a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:hidden bg-zinc-950 border-t border-zinc-800 px-8 py-6 flex flex-col gap-5 text-zinc-300"
        >
          <Link href="/listings" onClick={() => setMenuOpen(false)} className="hover:text-indigo-300">Find rooms</Link>
          <Link href="/signup?role=landlord" onClick={() => setMenuOpen(false)} className="hover:text-indigo-300">List property</Link>
          {user ? (
            <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-indigo-300">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" onClick={() => setMenuOpen(false)} className="hover:text-indigo-300">Log in</Link>
              <Link href="/signup" onClick={() => setMenuOpen(false)} className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold text-center">
                Get started
              </Link>
            </>
          )}
        </motion.div>
      )}
    </nav>
  )
}
