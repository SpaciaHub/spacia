'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useListPropertyAction } from '@/components/landing/useListPropertyAction'

export default function ListPropertyLink({ className, children, onNavigate }: { className?: string; children: ReactNode; onNavigate?: () => void }) {
  const { href, handleClick } = useListPropertyAction(onNavigate)
  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  )
}
