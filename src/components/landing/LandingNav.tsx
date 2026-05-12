'use client'

import Link from 'next/link'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'

export default function LandingNav() {
  const { user, loading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <nav className="w-full lg:h-[66px] h-[64px] fixed left-0 top-0 z-50 bg-[#FDFEFF] font-main text-[#4D575E] text-base shadow-sm">
      <div className="flex justify-between items-center h-full px-8 lg:px-[60px]">

        {/* Left links — desktop */}
        <ul className="hidden lg:flex items-center gap-12">
          <li>
            <Link href="/listings" className="hover:text-[#498262] transition-colors cursor-pointer">Browse</Link>
          </li>
          <li>
            <Link href="/signup" className="hover:text-[#498262] transition-colors cursor-pointer">Landlords</Link>
          </li>
        </ul>

        {/* Logo — center */}
        <Link href="/" className="text-2xl font-bold text-[#498262]">
          Spacia
        </Link>

        {/* Right links — desktop */}
        <ul className="hidden lg:flex items-center gap-10">
          {!loading && (
            user ? (
              <>
                <li>
                  <Link href="/dashboard" className="hover:text-[#498262] transition-colors">Dashboard</Link>
                </li>
                <li>
                  <Link href="/listings" className="bg-[#498262] hover:bg-[#152E20] transition-colors text-[#FDFEFF] px-6 py-2.5 rounded font-semibold">
                    Browse
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link href="/login" className="hover:text-[#498262] transition-colors">Log in</Link>
                </li>
                <li>
                  <Link href="/signup" className="bg-[#498262] hover:bg-[#152E20] transition-colors text-[#FDFEFF] px-6 py-2.5 rounded font-semibold">
                    Get started
                  </Link>
                </li>
              </>
            )
          )}
        </ul>

        {/* Hamburger — mobile */}
        <button className="lg:hidden" onClick={() => setMenuOpen(!menuOpen)}>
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

      {/* Mobile menu */}
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:hidden bg-[#FDFEFF] border-t border-[#E6E7E8] px-8 py-6 flex flex-col gap-5 text-[#4D575E]"
        >
          <Link href="/listings" onClick={() => setMenuOpen(false)} className="hover:text-[#498262]">Browse listings</Link>
          <Link href="/signup" onClick={() => setMenuOpen(false)} className="hover:text-[#498262]">Landlords</Link>
          {user ? (
            <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-[#498262]">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" onClick={() => setMenuOpen(false)} className="hover:text-[#498262]">Log in</Link>
              <Link href="/signup" onClick={() => setMenuOpen(false)} className="bg-[#498262] text-[#FDFEFF] px-5 py-2.5 rounded font-semibold text-center">
                Get started
              </Link>
            </>
          )}
        </motion.div>
      )}
    </nav>
  )
}
