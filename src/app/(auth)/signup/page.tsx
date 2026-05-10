'use client'

import Link from 'next/link'
import { useState } from 'react'
import { UserRole } from '@/types'

export default function SignupPage() {
  const [role, setRole] = useState<UserRole>('student')

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4 py-12">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md">
        <div className="mb-8">
          <Link href="/" className="text-2xl font-bold text-indigo-400">Spacia</Link>
          <h1 className="text-2xl font-bold text-white mt-6 mb-1">Create your account</h1>
          <p className="text-zinc-400 text-sm">Join thousands of students and landlords</p>
        </div>

        {/* Role selector */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {(['student', 'landlord'] as UserRole[]).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`py-3 rounded-xl text-sm font-medium border-2 transition-colors capitalize ${
                role === r
                  ? 'border-indigo-500 bg-indigo-600/20 text-indigo-400'
                  : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
              }`}
            >
              {r === 'landlord' ? 'Landlord / Agent' : 'Student'}
            </button>
          ))}
        </div>

        <form className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">Full name</label>
            <input
              type="text"
              placeholder="John Doe"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">Phone number</label>
            <input
              type="tel"
              placeholder="080XXXXXXXX"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {role === 'student' && (
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">University</label>
              <select className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                <option value="">Select your university</option>
                <option>University of Lagos (UNILAG)</option>
                <option>University of Ibadan (UI)</option>
                <option>Ahmadu Bello University (ABU)</option>
                <option>University of Nigeria, Nsukka (UNN)</option>
                <option>Obafemi Awolowo University (OAU)</option>
              </select>
            </div>
          )}

          {role === 'landlord' && (
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1">Business name (optional)</label>
              <input
                type="text"
                placeholder="Your agency name"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-500 transition-colors"
          >
            Create account
          </button>
        </form>

        <p className="text-center text-sm text-zinc-500 mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-400 font-medium hover:text-indigo-300">Log in</Link>
        </p>
      </div>
    </div>
  )
}
