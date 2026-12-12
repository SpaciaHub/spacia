'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

// Compact enquiry bar on phones, shown once the hero is out of view.
export default function VfMobileBar() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 260
      setShow(window.scrollY > window.innerHeight * 0.8 && !nearEnd)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <div className={`fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 transition-all duration-300 md:hidden ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}>
      <Link href="/listings" className="flex items-center justify-between rounded-full bg-white py-2 pl-5 pr-2 text-black shadow-2xl">
        <span className="text-sm font-medium">Rooms near your school</span>
        <span className="rounded-full bg-[#000] px-4 py-2.5 text-sm font-medium text-[#fff]">Search</span>
      </Link>
    </div>
  )
}
